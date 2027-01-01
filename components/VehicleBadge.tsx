import { VEHICLE_CLASSES } from '@/lib/data'

interface Props {
  vehicle: string
  /** Shorter text where space is tight; the color still comes from the vehicle */
  label?: string
  style?: React.CSSProperties
}

export default function VehicleBadge({ vehicle, label, style }: Props) {
  const cls = VEHICLE_CLASSES[vehicle] ?? ''
  return (
    <span className={`vehicle-badge ${cls}`} style={style}>
      {label ?? vehicle}
    </span>
  )
}
