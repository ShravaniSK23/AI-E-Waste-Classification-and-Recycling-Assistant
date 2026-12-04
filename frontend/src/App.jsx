import { MotionConfig } from 'framer-motion'
import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { LoadingSpinner } from './components/common/LoadingSpinner'
import { PageContainer } from './components/common/PageContainer'
import { Footer } from './components/layout/Footer'
import { Navbar } from './components/layout/Navbar'
import { ClassificationProvider } from './context/ClassificationContext'
import { Home } from './pages/Home'

const Scanner = lazy(() =>
  import('./pages/Scanner').then((m) => ({ default: m.Scanner })),
)
const Results = lazy(() =>
  import('./pages/Results').then((m) => ({ default: m.Results })),
)
const Assistant = lazy(() =>
  import('./pages/Assistant').then((m) => ({ default: m.Assistant })),
)
const History = lazy(() =>
  import('./pages/History').then((m) => ({ default: m.History })),
)
const Dashboard = lazy(() =>
  import('./pages/Dashboard').then((m) => ({ default: m.Dashboard })),
)
const About = lazy(() =>
  import('./pages/About').then((m) => ({ default: m.About })),
)
const NotFound = lazy(() =>
  import('./pages/NotFound').then((m) => ({ default: m.NotFound })),
)

function RouteFallback() {
  return (
    <PageContainer className="flex min-h-[50vh] items-center justify-center py-16">
      <LoadingSpinner label="Loading page..." size="lg" />
    </PageContainer>
  )
}

function AppRoutes() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAF7] text-[#17211B]">
      <Navbar />
      <main id="main-content" className="flex-1">
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/scan" element={<Scanner />} />
            <Route path="/results" element={<Results />} />
            <Route path="/assistant" element={<Assistant />} />
            <Route path="/history" element={<History />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/about" element={<About />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
    </div>
  )
}

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ClassificationProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </ClassificationProvider>
    </MotionConfig>
  )
}

export default App
