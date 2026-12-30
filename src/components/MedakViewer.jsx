import OutdoorViewer from './OutdoorViewer'
import { PLACES } from '../data/medakPlaces'

const load = () => import('../lib/medak/scene').then((m) => m.createMedakScene)

export default function MedakViewer({ back }) {
  return <OutdoorViewer back={back} name="Medak Cathedral" places={PLACES} enter="Enter the grounds" load={load} />
}
