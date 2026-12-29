import { useGLTF } from '@react-three/drei';
import { patiently } from '../utils/patiently';

const DECODER = `${process.env.ASSET_PREFIX || './'}/draco/`;

/**
 * The decoder of the models is downloaded once for all of them, and the loader
 * keeps its failure without a word: the model then never came.
 */
const patientDecoder = (loader) => {
    const { setDRACOLoader } = Object.getPrototypeOf(loader);
    loader.setDRACOLoader = (decoder) => {
        if (!Object.hasOwn(decoder, '_loadLibrary')) {
            const load = decoder._loadLibrary.bind(decoder);
            decoder._loadLibrary = (...file) => patiently(() => load(...file), { lost: () => true });
        }
        return setDRACOLoader.call(loader, decoder);
    };
};

/** A glTF model, with the decoder shipped with the app */
const useModel = (file) => useGLTF(file, DECODER, true, patientDecoder);

export default useModel;
