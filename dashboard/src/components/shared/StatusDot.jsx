export function StatusDot({ status }) {
  const color =
    status === 'running' ? 'bg-green-400' :
    status === 'exited'  ? 'bg-red-500' :
    'bg-yellow-400'

  return <span className={`inline-block w-2 h-2 rounded-full ${color}`} />
}
