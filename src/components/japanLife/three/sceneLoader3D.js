/**
 * Dynamic On-Demand 3D Zone Scene Loader (Splits 13 Three.js zone builders into lightweight lazy chunks!)
 * Prevents loading all 13 Osaka 3D zones up-front on mobile 4G networks.
 */

export const loadSceneBuilder3D = async (zoneId) => {
    switch (zoneId) {
        case 'airport': {
            const m = await import('./sceneBuildersIndoor');
            return m.buildAirportScene;
        }
        case 'apartment': {
            const m = await import('./sceneBuildersIndoor');
            return m.buildApartmentScene;
        }
        case 'trash_yard': {
            const m = await import('./sceneBuildersTrashYard');
            return m.buildTrashYardScene;
        }
        case 'asahi_shop': {
            const m = await import('./sceneBuildersAsahi');
            return m.buildAsahiShopScene;
        }
        case 'asahi_route': {
            const m = await import('./sceneBuildersAsahi');
            return m.buildAsahiRouteScene;
        }
        case 'school': {
            const m = await import('./sceneBuildersSchool');
            return m.buildLanguageSchoolScene;
        }
        case 'konbini': {
            const m = await import('./sceneBuildersCity');
            return m.buildKonbiniScene;
        }
        case 'station': {
            const m = await import('./sceneBuildersCity');
            return m.buildStationScene;
        }
        case 'street': {
            const m = await import('./sceneBuildersCity');
            return m.buildStreetScene;
        }
        case 'cafe': {
            const m = await import('./sceneBuildersLife');
            return m.buildCafeScene;
        }
        case 'clinic': {
            const m = await import('./sceneBuildersLife');
            return m.buildClinicScene;
        }
        case 'office': {
            const m = await import('./sceneBuildersLife');
            return m.buildOfficeScene;
        }
        case 'matsuri': {
            const m = await import('./sceneBuildersFinale');
            return m.buildMatsuriScene;
        }
        default: {
            const m = await import('./sceneBuildersIndoor');
            return m.buildAirportScene;
        }
    }
};
