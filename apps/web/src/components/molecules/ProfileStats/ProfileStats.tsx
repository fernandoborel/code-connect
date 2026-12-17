export interface ProfileStatsProps {
  postsCount: number
  connectionsCount: number
  className?: string
}

const format = (value: number) => value.toLocaleString('pt-BR')

/** "3 Projetos   25 Conexões" do cabeçalho do perfil (número em negrito, com singular/plural). */
export function ProfileStats({ postsCount, connectionsCount, className = '' }: ProfileStatsProps) {
  const stats = [
    { value: postsCount, label: postsCount === 1 ? 'Projeto' : 'Projetos' },
    { value: connectionsCount, label: connectionsCount === 1 ? 'Conexão' : 'Conexões' },
  ]
  return (
    <dl className={`flex flex-wrap items-center gap-x-6 gap-y-2 text-lg/normal text-input ${className}`}>
      {stats.map((stat) => (
        <div key={stat.label} className="flex flex-row-reverse items-center gap-2">
          <dt>{stat.label}</dt>
          <dd className="font-semibold">{format(stat.value)}</dd>
        </div>
      ))}
    </dl>
  )
}
