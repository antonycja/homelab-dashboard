import { Header } from '@/components/Header'
import { SystemHealthWidget } from '@/components/widgets/SystemHealthWidget'
import { NetworkWidget } from '@/components/widgets/NetworkWidget'
import { TorrentListWidget } from '@/components/widgets/TorrentListWidget'
import { LibraryStatsWidget } from '@/components/widgets/LibraryStatsWidget'
import { JellyfinWidget } from '@/components/widgets/JellyfinWidget'
import { RecentActivityWidget } from '@/components/widgets/RecentActivityWidget'
import { SearchWidget } from '@/components/widgets/SearchWidget'
import { ServiceLauncherGrid } from '@/components/widgets/ServiceLauncherGrid'
import { PiholeWidget } from '@/components/widgets/PiholeWidget'
import { PiStatsWidget } from '@/components/widgets/PiStatsWidget'
import { SmartThingsWidget } from '@/components/widgets/SmartThingsWidget'

export default function HomePage() {
  return (
    <main className="relative z-10 min-h-screen p-3 sm:p-5 lg:p-8">
      <Header />

      <div className="grid grid-cols-12 gap-3 sm:gap-4">
        <SystemHealthWidget />
        <NetworkWidget />
        <JellyfinWidget />

        <PiStatsWidget />
        <PiholeWidget />
        <LibraryStatsWidget />

        <TorrentListWidget />
        <SearchWidget />

        <SmartThingsWidget />
        <RecentActivityWidget />

        <ServiceLauncherGrid serverIp={process.env.SERVER_IP || '192.168.0.32'} />
      </div>
    </main>
  )
}
