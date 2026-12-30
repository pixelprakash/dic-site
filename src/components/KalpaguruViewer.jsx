import OutdoorViewer from './OutdoorViewer'
import { PLACES } from '../data/kalpaguruPlaces'

const load = () => import('../lib/kalpaguru/scene').then((m) => m.createKalpaguruScene)

export default function KalpaguruViewer({ back }) {
  return <OutdoorViewer back={back} name="Kalpaguru Temple" places={PLACES} enter="Enter the grounds" load={load} />
}
