import { useOcearoContext } from '../context/OcearoContext';
import { writes } from './textDetail';

/** Whether the level chosen by the crew writes `what` (see textDetail.js) */
const useWrites = (what) => writes(useOcearoContext().states.textDetail, what);

export default useWrites;
