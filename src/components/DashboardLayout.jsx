import AppSidebar from './AppSidebar'
import AppHeader from './AppHeader'

export default function DashboardLayout({ children }) {
  return (
    <div className="flex min-h-screen bg-[#F5F7FC] dark:bg-[#101828]">
      <div className="hidden shrink-0 md:block">
        <AppSidebar />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader />
        <main className="flex-1 p-5 sm:p-8">
          {children}
        </main>
      </div>
    </div>
  )
}