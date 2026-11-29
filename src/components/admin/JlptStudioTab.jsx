import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    JLPT_LEVELS, getMondaiListForLevel, getMondaiMeta, parseYearlyExamMeta,
    resolveQuestionMondai, getDynamicJlptYears, loadStoredCustomJlptYears
} from '../jlptTest/jlptYearlyConstants';
import {
    decodeAudioFile, uploadFileToFirebaseStorage, formatTimeShort
} from '../../utils/jlptAudioProcessor';
import {
    buildAudioDraftKeys,
    saveCachedAudioSourceFile,
    saveLocalAudioSliceConfig,
    loadLocalAudioSliceConfig,
    sanitizeAudioSliceConfig
} from '../../utils/jlptAudioDraftCache';
import {
    buildAuthoredTestObject, mergeListeningIntoExistingTest,
    splitListeningIntoMondaiTests, saveAuthoredTestToFirestore,
    splitAndOverwriteMondaiTests, syncListeningChangesToLinkedTests,
    fetchCustomJlptYears, saveCustomJlptYear
} from '../../services/ai/jlptAuthoringService';
import { ensureFullTestLoaded } from '../../services/jlptDataService';
import JlptStudioMetaCard from './JlptStudioMetaCard';
import JlptStudioInputGrid from './JlptStudioInputGrid';
import JlptStudioEditorPanel from './JlptStudioEditorPanel';
import PdfImageCropperModal from './PdfImageCropperModal';
import MondaiAudioSlicerModal from './MondaiAudioSlicerModal';
import { showToast } from '../../utils/toast';

/**
 * Streamlined JLPT Studio: Gemini Pro (Neon) JSON importer + manual Mondai audio slicing.
 */
const JlptStudioTab = ({
    initialAuthorMode = 'yearly',
    initialLevel = 'N3',
    initialYear = 2024,
    initialSession = '12',
    initialMondai = 1,
    initialTargetTestId = '',
    existingTests = [],
    onTestSaved = () => {},
    onTestRemoved = () => {}
}) => {
    const normalizeMode = (m) => (m === 'mondai' || m === 'append' || m === 'mock' ? m : 'yearly');
    const [authorMode, setAuthorMode] = useState(normalizeMode(initialAuthorMode));
    const [level, setLevel] = useState(JLPT_LEVELS.includes(initialLevel) ? initialLevel : 'N3');
    const [examYear, setExamYear] = useState(Number(initialYear) || 2024);
    const [examSession, setExamSession] = useState(initialSession === '07' ? '07' : '12');
    const [mondaiNumber, setMondaiNumber] = useState(Number(initialMondai) || 1);
    const [customTitle, setCustomTitle] = useState('');
    const [sourceName, setSourceName] = useState('');
    const [isPremium, setIsPremium] = useState(false);
    const [customYears, setCustomYears] = useState(() => loadStoredCustomJlptYears());

    useEffect(() => {
        let mounted = true;
        fetchCustomJlptYears().then((yrs) => {
            if (mounted && Array.isArray(yrs)) setCustomYears(yrs);
        });
        return () => { mounted = false; };
    }, []);

    const availableYears = getDynamicJlptYears(existingTests, customYears);

    const handleAddCustomYear = async (yearToAdd) => {
        const next = await saveCustomJlptYear(yearToAdd, customYears);
        setCustomYears(next);
        setExamYear(Number(yearToAdd));
        showToast(`Đã thêm năm ${yearToAdd} vào danh sách!`, 'success');
    };

    // Append/Edit existing exam state
    const [targetTestId, setTargetTestId] = useState(initialTargetTestId || '');
    const [targetOldTest, setTargetOldTest] = useState(null);
    const lastLoadedTestIdRef = useRef('');
    const [loadingOldTest, setLoadingOldTest] = useState(false);
    const [attachToYearly, setAttachToYearly] = useState(true);
    const [replaceOldListening, setReplaceOldListening] = useState(true);

    // Audio & optional PDF figure cropper state
    const [audioFile, setAudioFile] = useState(null);
    const [audioBuffer, setAudioBuffer] = useState(null);
    const [audioUrl, setAudioUrl] = useState('');
    const [audioUploadPct, setAudioUploadPct] = useState(0);
    const [uploadingAudio, setUploadingAudio] = useState(false);
    const [listenFiles, setListenFiles] = useState([]);

    // Draft Output State
    const [listeningQuestions, setListeningQuestions] = useState([]);
    const [nonListeningSections, setNonListeningSections] = useState([]);
    const [editorSubTab, setEditorSubTab] = useState('listening'); // 'listening' | 'reading' | 'json'
    const [savingDb, setSavingDb] = useState(false);

    // Mondai / Full Audio Slicer & PDF Cropper Modals
    const [audioSlicerMode, setAudioSlicerMode] = useState(null); // null | 'full' | 'mondai'
    const [mondaiAudioUrls, setMondaiAudioUrls] = useState({});
    const [audioSliceConfig, setAudioSliceConfig] = useState(null);
    const [cropTargetIdx, setCropTargetIdx] = useState(null);

    const audioDraftKeys = useMemo(
        () => buildAudioDraftKeys({ targetTestId, level, examYear, examSession, authorMode, mondaiNumber }),
        [targetTestId, level, examYear, examSession, authorMode, mondaiNumber]
    );

    const firstListenPdf = listenFiles.find((f) => (f.name || '').toLowerCase().endsWith('.pdf')) || null;
    const listenImageFiles = listenFiles.filter((f) => f.type?.startsWith('image/'));

    useEffect(() => {
        if (['mondai', 'yearly', 'append', 'mock'].includes(initialAuthorMode)) setAuthorMode(initialAuthorMode);
        if (JLPT_LEVELS.includes(initialLevel)) setLevel(initialLevel);
        if (initialYear) setExamYear(Number(initialYear));
        if (initialSession === '07' || initialSession === '12') setExamSession(initialSession);
        if (initialMondai) setMondaiNumber(Number(initialMondai));
        if (initialTargetTestId) setTargetTestId(initialTargetTestId);
    }, [initialAuthorMode, initialLevel, initialYear, initialSession, initialMondai, initialTargetTestId]);

    // Load complete sections when selecting an existing exam to edit or append audio
    useEffect(() => {
        if ((authorMode !== 'append' && authorMode !== 'mondai') || !targetTestId) {
            if (authorMode !== 'append') setTargetOldTest(null);
            return;
        }
        let cancelled = false;
        const loadTarget = async () => {
            setLoadingOldTest(true);
            try {
                const candidate = existingTests.find((t) => t.id === targetTestId);
                let fullTest = candidate;
                if (!fullTest || !Array.isArray(fullTest.sections) || fullTest.sections.length === 0) {
                    fullTest = (await ensureFullTestLoaded(targetTestId, candidate?.level)) || candidate;
                }
                if (cancelled) return;
                if (fullTest) {
                    if (lastLoadedTestIdRef.current && lastLoadedTestIdRef.current !== fullTest.id) {
                        setAudioFile(null);
                        setAudioBuffer(null);
                    }
                    lastLoadedTestIdRef.current = fullTest.id;
                    setTargetOldTest(fullTest);
                    if (JLPT_LEVELS.includes(fullTest.level)) setLevel(fullTest.level);
                    const meta = parseYearlyExamMeta(fullTest);
                    if (meta.year) setExamYear(meta.year);
                    if (meta.session) setExamSession(meta.session);
                    if (fullTest.mondaiNumber) setMondaiNumber(Number(fullTest.mondaiNumber));
                    setIsPremium(Boolean(fullTest.isPremium));
                    if (fullTest.title) setCustomTitle(fullTest.title);
                    if (fullTest.sourceName) setSourceName(fullTest.sourceName);
                    setAttachToYearly(fullTest.category !== 'mock' && !fullTest.isMockExam);

                    const loadedKeys = buildAudioDraftKeys({
                        targetTestId: fullTest.id,
                        level: fullTest.level || 'N3',
                        examYear: meta.year || 2024,
                        examSession: meta.session || '12',
                        authorMode,
                        mondaiNumber: fullTest.mondaiNumber || 1
                    });
                    const localSliceCfg = loadLocalAudioSliceConfig(loadedKeys);
                    const remoteSliceCfg = fullTest.audioSliceConfig || null;
                    const restoredSliceCfg = remoteSliceCfg && localSliceCfg
                        ? ((Number(localSliceCfg.updatedAt) || 0) > (Number(remoteSliceCfg.updatedAt) || 0)
                            ? { ...remoteSliceCfg, ...localSliceCfg }
                            : { ...localSliceCfg, ...remoteSliceCfg })
                        : (remoteSliceCfg || localSliceCfg || null);
                    setAudioSliceConfig(restoredSliceCfg);

                    const keptNonListen = (fullTest.sections || []).filter((s) => s.type !== 'listening');
                    setNonListeningSections(keptNonListen);

                    const existingListenSec = (fullTest.sections || []).find((s) => s?.type === 'listening');
                    const existingListenQs = [];
                    (fullTest.sections || []).forEach((s) => {
                        if (s.type === 'listening' && Array.isArray(s.questions)) {
                            existingListenQs.push(...s.questions);
                        }
                    });
                    if (existingListenQs.length > 0) {
                        setListeningQuestions(existingListenQs);
                        const extractedMondaiUrls = { ...(fullTest.mondaiAudioUrls || {}) };
                        existingListenQs.forEach((q) => {
                            if (q?.audioUrl && !String(q.audioUrl).startsWith('blob:')) {
                                const mNum = resolveQuestionMondai(q);
                                if (!extractedMondaiUrls[mNum]) extractedMondaiUrls[mNum] = q.audioUrl;
                            }
                        });
                        const distinctQuestionUrls = new Set(
                            existingListenQs.map((q) => String(q?.audioUrl || '').trim()).filter((u) => u && !u.startsWith('blob:'))
                        );
                        const explicitFull = String(fullTest.fullListeningAudioUrl || existingListenSec?.fullAudioUrl || '').trim();
                        const inferredSingleFull = !explicitFull && distinctQuestionUrls.size === 1
                            ? Array.from(distinctQuestionUrls)[0]
                            : '';

                        // Only treat extractedMondaiUrls as sliced Mondai tracks when they are explicitly distinct or stored
                        if (Object.keys(fullTest.mondaiAudioUrls || {}).length > 0 || distinctQuestionUrls.size > 1) {
                            setMondaiAudioUrls(extractedMondaiUrls);
                        } else {
                            setMondaiAudioUrls({});
                        }
                        setAudioUrl(explicitFull || inferredSingleFull || '');
                        setEditorSubTab('listening');
                    } else if (keptNonListen.length > 0) {
                        setEditorSubTab('reading');
                    }
                }
            } catch (err) {
                if (!cancelled) showToast('Không tải được chi tiết đề cũ: ' + err.message, 'error');
            } finally {
                if (!cancelled) setLoadingOldTest(false);
            }
        };
        loadTarget();
        return () => { cancelled = true; };
    }, [authorMode, targetTestId, existingTests]);

    const handleSelectAudio = async (file, { silent = false } = {}) => {
        if (!file) return;
        setAudioFile(file);
        saveCachedAudioSourceFile(audioDraftKeys, file).catch(() => {});
        try {
            const decoded = await decodeAudioFile(file);
            setAudioBuffer(decoded.audioBuffer);
            setAudioSliceConfig((prev) => {
                const next = sanitizeAudioSliceConfig({
                    ...(prev || {}),
                    sourceFileName: file.name,
                    sourceDurationSec: decoded.durationSec,
                    updatedAt: Date.now()
                });
                if (next) saveLocalAudioSliceConfig(audioDraftKeys, next);
                return next;
            });
            if (!silent) {
                showToast(`Đã nạp file "${file.name}" (${formatTimeShort(decoded.durationSec)}). Bấm "Cắt Audio Full" hoặc "Cắt Audio theo Mondai"!`, 'success');
            }
        } catch (err) {
            if (!silent) showToast('Không đọc được file audio này: ' + err.message, 'error');
        }
    };

    const handleUploadAudioNow = async () => {
        if (!audioFile) return showToast('Vui lòng chọn file MP3 trước.', 'warning');
        setUploadingAudio(true);
        try {
            const ext = (audioFile.name.split('.').pop() || 'mp3').toLowerCase();
            const slug = authorMode === 'mondai'
                ? `${level.toLowerCase()}_${examYear}_${examSession}_m${mondaiNumber}_${Date.now()}`
                : `${level.toLowerCase()}_${examYear}_${examSession}_${Date.now()}`;
            const storagePath = `jlpt_audio/${level.toLowerCase()}/${slug}.${ext}`;
            const remoteUrl = await uploadFileToFirebaseStorage(audioFile, storagePath, (pct) => setAudioUploadPct(pct));
            setAudioUrl(remoteUrl);
            setAudioSliceConfig((prev) => {
                const next = sanitizeAudioSliceConfig({
                    ...(prev || {}),
                    sourceAudioUrl: remoteUrl,
                    sourceFileName: audioFile.name,
                    sourceDurationSec: audioBuffer?.duration || prev?.sourceDurationSec || null,
                    updatedAt: Date.now()
                });
                if (next) saveLocalAudioSliceConfig(audioDraftKeys, next);
                return next;
            });
            // Preserve existing per-Mondai sliced q.audioUrl; only backfill questions with no audioUrl yet
            setListeningQuestions((prev) => prev.map((q) => (
                q?.audioUrl ? q : { ...q, audioUrl: remoteUrl }
            )));
            showToast('Đã upload Audio Full cho Thi thực tế (các đoạn cắt M1..M5 đã có vẫn được giữ nguyên)!', 'success');
            return remoteUrl;
        } catch (err) {
            showToast('Upload Storage thất bại: ' + err.message, 'error');
            return null;
        } finally {
            setUploadingAudio(false);
        }
    };

    const buildCurrentTestPayload = () => {
        const cleanFullUrl = audioUrl && !String(audioUrl).startsWith('blob:') ? String(audioUrl).trim() : '';
        if (authorMode === 'append') {
            if (!targetOldTest) {
                return {
                    id: targetTestId || 'pending-old-test',
                    title: customTitle.trim() || `Chưa chọn đề cũ (${level})`,
                    level,
                    ...(cleanFullUrl ? { fullListeningAudioUrl: cleanFullUrl } : {}),
                    ...(Object.keys(mondaiAudioUrls || {}).length > 0 ? { mondaiAudioUrls } : {}),
                    sections: listeningQuestions.length > 0
                        ? [...nonListeningSections, {
                            type: 'listening',
                            title: 'Nghe hiểu (聴解)',
                            ...(cleanFullUrl ? { fullAudioUrl: cleanFullUrl } : {}),
                            questions: listeningQuestions
                        }]
                        : [...nonListeningSections]
                };
            }
            return mergeListeningIntoExistingTest(targetOldTest, listeningQuestions, {
                level,
                examYear,
                examSession,
                attachToYearly,
                replaceExistingListening: replaceOldListening,
                preservedSections: nonListeningSections,
                customTitle,
                isPremium,
                fullListeningAudioUrl: cleanFullUrl,
                mondaiAudioUrls,
                audioSliceConfig: sanitizeAudioSliceConfig(audioSliceConfig)
            });
        }

        const secs = [...nonListeningSections];
        if (listeningQuestions.length > 0) {
            const mMeta = authorMode === 'mondai' ? getMondaiMeta(level, mondaiNumber) : null;
            secs.push({
                type: 'listening',
                title: authorMode === 'mondai' && mMeta
                    ? `Mondai ${mMeta.mondai}: ${mMeta.ja} · ${mMeta.vi}`
                    : 'Nghe hiểu (聴解)',
                ...(authorMode !== 'mondai' && cleanFullUrl ? { fullAudioUrl: cleanFullUrl } : {}),
                questions: listeningQuestions
            });
        }
        return buildAuthoredTestObject({
            mode: authorMode,
            level,
            examYear,
            examSession,
            mondaiNumber,
            customTitle,
            sourceName,
            sections: secs,
            isPremium,
            fullListeningAudioUrl: cleanFullUrl,
            mondaiAudioUrls,
            audioSliceConfig: sanitizeAudioSliceConfig(audioSliceConfig)
        });
    };

    const handleSaveToApp = async () => {
        if (authorMode === 'append' && !targetOldTest) {
            return showToast('Vui lòng chọn đề cũ trước khi lưu.', 'warning');
        }
        const testObj = buildCurrentTestPayload();
        if (!testObj?.sections?.length) return showToast('Chưa có câu hỏi nào để lưu.', 'warning');
        setSavingDb(true);
        try {
            const saved = await saveAuthoredTestToFirestore(testObj);
            if (authorMode === 'append') setTargetOldTest(saved);
            onTestSaved(saved);
            const synced = await syncListeningChangesToLinkedTests({
                updatedTest: saved,
                allTests: existingTests,
                onTestSynced: onTestSaved
            });
            showToast(
                synced.length > 0
                    ? `Đã lưu "${saved.title}" và đồng bộ tự động ${synced.length} phần Nghe theo Mondai!`
                    : `Đã lưu "${saved.title}" lên hệ thống!`,
                'success'
            );
        } catch (err) {
            showToast(err.message, 'error');
        } finally {
            setSavingDb(false);
        }
    };

    const handleSplitAndSaveMondais = async () => {
        const testObj = buildCurrentTestPayload();
        const mondaiTests = splitListeningIntoMondaiTests(testObj);
        if (!mondaiTests.length) return showToast('Chưa có câu nghe hiểu nào để tách Mondai.', 'warning');

        const urlSet = new Set(
            listeningQuestions
                .map((q) => String(q?.audioUrl || '').trim())
                .filter((u) => u && !u.startsWith('blob:'))
        );
        const hasTimestampSlices = listeningQuestions.some(
            (q) => typeof q?.audioStartSec === 'number' && typeof q?.audioEndSec === 'number' && q.audioEndSec > q.audioStartSec
        );
        if (mondaiTests.length > 1 && urlSet.size === 1 && !hasTimestampSlices) {
            return showToast(
                '⚠️ Các Mondai đang dùng chung 1 file Audio Full chưa cắt! Hãy bấm "Cắt Audio theo Mondai" (chọn "Cắt, Upload & Gắn tự động vào từng Mondai") trước khi Tách & Lưu Menu Mondai.',
                'warning'
            );
        }

        setSavingDb(true);
        try {
            const { savedParent, savedMondais, removedIds } = await splitAndOverwriteMondaiTests({
                yearlyTest: testObj,
                existingTests,
                syncParentTest: authorMode === 'yearly' || (authorMode === 'append' && Boolean(targetOldTest))
            });
            if (savedParent) {
                if (authorMode === 'append') setTargetOldTest(savedParent);
                onTestSaved(savedParent);
            }
            removedIds.forEach((oldId) => onTestRemoved(oldId));
            savedMondais.forEach((mt) => onTestSaved(mt));
            showToast(
                `Đã tách & ghi đè ${savedMondais.length} bộ Nghe chuẩn từng Mondai cho ${level} (kèm đồng bộ audio cắt mới)!`,
                'success'
            );
        } catch (err) {
            showToast(err.message, 'error');
        } finally {
            setSavingDb(false);
        }
    };

    const applyFullAudioUrlOnly = (nextUrl) => {
        setAudioUrl(nextUrl);
    };

    const applyAudioUrlToAllListening = (nextUrl, { overwriteExisting = false } = {}) => {
        const clean = String(nextUrl || '').trim();
        if (!clean) return;
        setAudioUrl(clean);
        setListeningQuestions((prev) => prev.map((q) => (
            overwriteExisting || !q?.audioUrl ? { ...q, audioUrl: clean } : q
        )));
        showToast(
            overwriteExisting
                ? 'Đã ghi đè URL audio cho toàn bộ câu nghe.'
                : 'Đã điền link vào các câu nghe chưa có audio riêng.',
            'success'
        );
    };

    const handleApplyFullAudio = (remoteUrl) => {
        const clean = String(remoteUrl || '').trim();
        if (!clean) return;
        setAudioUrl(clean);
        // Keep existing per-Mondai sliced q.audioUrl intact; only backfill questions with no audioUrl yet
        setListeningQuestions((prev) => prev.map((q) => (
            q?.audioUrl ? q : { ...q, audioUrl: clean }
        )));
    };

    const handleApplyMondaiAudios = (urlMap = {}) => {
        setMondaiAudioUrls((prev) => ({ ...prev, ...urlMap }));
        setListeningQuestions((prev) => prev.map((q) => {
            const mNum = resolveQuestionMondai(q);
            const slicedUrl = urlMap[mNum];
            if (!slicedUrl) return q;
            const next = { ...q, audioUrl: slicedUrl };
            delete next.audioStartSec;
            delete next.audioEndSec;
            return next;
        }));
        showToast(`Đã gắn audio theo Mondai cho ${Object.keys(urlMap).map((k) => `M${k}`).join(', ')}.`, 'success');
    };

    const addBlankListeningQuestion = () => {
        const mMeta = getMondaiMeta(level, authorMode === 'mondai' ? mondaiNumber : 1);
        setListeningQuestions((prev) => ([
            ...prev,
            {
                mondai: mMeta.mondai,
                mondaiTitle: `Mondai ${mMeta.mondai}: ${mMeta.ja} · ${mMeta.vi}`,
                questionNumber: prev.length + 1,
                question: '',
                options: ['1', '2', '3', '4'],
                correctAnswer: 0,
                answer: 0,
                audioUrl: audioUrl || '',
                imageUrl: '',
                script: [{ speaker: 'M', ja: '', vi: '' }],
                explanation: ''
            }
        ]));
    };

    const currentTestPreview = buildCurrentTestPayload();
    const mondaiChoices = getMondaiListForLevel(level);
    const totalLangQ = nonListeningSections.reduce((s, sec) => s + (sec.questions?.length || 0), 0);

    return (
        <div className="space-y-6 animate-fade-in">
            <JlptStudioMetaCard
                authorMode={authorMode}
                setAuthorMode={setAuthorMode}
                level={level}
                setLevel={setLevel}
                examYear={examYear}
                setExamYear={setExamYear}
                availableYears={availableYears}
                onAddCustomYear={handleAddCustomYear}
                examSession={examSession}
                setExamSession={setExamSession}
                mondaiNumber={mondaiNumber}
                setMondaiNumber={setMondaiNumber}
                mondaiChoices={mondaiChoices}
                customTitle={customTitle}
                setCustomTitle={setCustomTitle}
                sourceName={sourceName}
                setSourceName={setSourceName}
                defaultTitle={currentTestPreview.title}
                isPremium={isPremium}
                setIsPremium={setIsPremium}
                existingTests={existingTests}
                targetTestId={targetTestId}
                onSelectTargetTest={setTargetTestId}
                targetOldTest={targetOldTest}
                loadingOldTest={loadingOldTest}
                attachToYearly={attachToYearly}
                setAttachToYearly={setAttachToYearly}
                replaceOldListening={replaceOldListening}
                setReplaceOldListening={setReplaceOldListening}
            />

            <JlptStudioInputGrid
                audioFile={audioFile}
                audioBuffer={audioBuffer}
                audioUploadPct={audioUploadPct}
                uploadingAudio={uploadingAudio}
                audioUrl={audioUrl}
                handleSelectAudio={handleSelectAudio}
                handleUploadAudioNow={handleUploadAudioNow}
                onChangeFullAudioUrl={applyFullAudioUrlOnly}
                applyAudioUrlToAllListening={applyAudioUrlToAllListening}
                listenFiles={listenFiles}
                setListenFiles={setListenFiles}
                onOpenFullAudioTrimmer={() => setAudioSlicerMode('full')}
                onOpenMondaiSlicer={() => setAudioSlicerMode('mondai')}
                mondaiAudioUrls={mondaiAudioUrls}
                listeningQuestions={listeningQuestions}
            />

            <JlptStudioEditorPanel
                editorSubTab={editorSubTab}
                setEditorSubTab={setEditorSubTab}
                listeningQuestions={listeningQuestions}
                setListeningQuestions={setListeningQuestions}
                totalLangQ={totalLangQ}
                savingDb={savingDb}
                handleSaveToApp={handleSaveToApp}
                authorMode={authorMode}
                handleSplitAndSaveMondais={handleSplitAndSaveMondais}
                currentTestPreview={currentTestPreview}
                level={level}
                examYear={examYear}
                examSession={examSession}
                addBlankListeningQuestion={addBlankListeningQuestion}
                firstListenPdf={firstListenPdf}
                listenImageFiles={listenImageFiles}
                setCropTargetIdx={setCropTargetIdx}
                nonListeningSections={nonListeningSections}
                setNonListeningSections={setNonListeningSections}
                mondaiAudioUrls={mondaiAudioUrls}
                audioUrl={audioUrl}
                onOpenFullAudioTrimmer={() => setAudioSlicerMode('full')}
                onOpenMondaiSlicer={() => setAudioSlicerMode('mondai')}
            />

            <MondaiAudioSlicerModal
                isOpen={Boolean(audioSlicerMode)}
                onClose={() => setAudioSlicerMode(null)}
                mode={audioSlicerMode || 'mondai'}
                onChangeMode={setAudioSlicerMode}
                level={level}
                examYear={examYear}
                examSession={examSession}
                draftKeys={audioDraftKeys}
                audioFile={audioFile}
                audioBuffer={audioBuffer}
                onSelectAudioFile={handleSelectAudio}
                initialFullAudioUrl={audioUrl}
                initialMondaiUrls={mondaiAudioUrls}
                initialAudioSliceConfig={audioSliceConfig}
                onAudioSliceConfigChange={(nextCfg) => {
                    const clean = sanitizeAudioSliceConfig(nextCfg);
                    setAudioSliceConfig(clean);
                    if (clean) saveLocalAudioSliceConfig(audioDraftKeys, clean);
                }}
                listeningCountByMondai={listeningQuestions.reduce((acc, q) => {
                    const m = resolveQuestionMondai(q);
                    acc[m] = (acc[m] || 0) + 1;
                    return acc;
                }, {})}
                onApplyFullAudio={handleApplyFullAudio}
                onApplyMondaiAudios={handleApplyMondaiAudios}
            />

            <PdfImageCropperModal
                isOpen={cropTargetIdx !== null}
                onClose={() => setCropTargetIdx(null)}
                pdfFile={firstListenPdf}
                imageFiles={listenImageFiles}
                storagePrefix={`jlpt_images/${level.toLowerCase()}_${examYear}_${examSession}`}
                onCropComplete={(imgUrl) => {
                    if (cropTargetIdx !== null) {
                        setListeningQuestions((prev) =>
                            prev.map((q, idx) => (idx === cropTargetIdx ? { ...q, imageUrl: imgUrl } : q))
                        );
                        showToast('Đã cắt & gắn hình vào câu hỏi!', 'success');
                    }
                }}
            />
        </div>
    );
};

export default JlptStudioTab;
