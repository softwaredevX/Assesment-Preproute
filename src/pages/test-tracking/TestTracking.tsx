import MainLayout from '../../components/layout/MainLayout'

function TestTracking() {
  return (
    <MainLayout breadcrumb="Test Tracking">
      <div className="rounded-md border border-[#d6dbe8] bg-white p-6">
        <h1 className="text-2xl font-semibold text-[#2f3643]">Test Tracking</h1>
        <p className="mt-2 text-[#5e6779]">Track and manage your tests here.</p>
      </div>
    </MainLayout>
  )
}

export default TestTracking
