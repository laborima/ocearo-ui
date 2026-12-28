import { useEnvironment, useGLTF, useTexture } from '@react-three/drei';

/** Forgets a model or a picture that did not load, so that it is asked again */
const clearAsset = (file) => {
    useGLTF.clear(file);
    useTexture.clear(file);
    useEnvironment.clear({ files: file });
};

export default clearAsset;
