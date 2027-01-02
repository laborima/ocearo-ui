import dufour310 from '@/public/boats/default/polar/polar.json';

/** The boat whose polar Ocearo used for everyone until 2.3.0: hers only, now that she is chosen */
const DUFOUR_310 = {
    model: 'Dufour 310 Grand Large', type: 'sail', length: 9.48, beam: 3.25, keel: 'lifting', draft: 2.1, draftUp: 0.9,
    polar: { origin: 'template', name: 'Dufour 310 Grand Large', estimated: false, vpp: dufour310.vpp },
};

export default DUFOUR_310;
