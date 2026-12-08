import { useState, useEffect, lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { ThemeProvider } from './context/ThemeContext'
import { ConsentProvider } from './context/ConsentContext'
import { AdSenseProvider } from './components/ads'
import { Header } from './components/layout/Header'
import { Footer } from './components/layout/Footer'
import { CookieConsentBanner } from './components/common/CookieConsentBanner'
import { HomePage } from './pages/HomePage'
import { InfoModal, type ModalType } from './components/modals/InfoModal'

const ToolsDirectoryPage = lazy(() => import('./pages/ToolsDirectoryPage').then((m) => ({ default: m.ToolsDirectoryPage })))
const VideoCropperPage = lazy(() => import('./pages/VideoCropperPage').then((m) => ({ default: m.VideoCropperPage })))
const ImageCropperPage = lazy(() => import('./pages/ImageCropperPage').then((m) => ({ default: m.ImageCropperPage })))
const YouTubeLinkAnalyzerPage = lazy(() => import('./pages/YouTubeLinkAnalyzerPage').then((m) => ({ default: m.YouTubeLinkAnalyzerPage })))
const LocalVideoConverterPage = lazy(() => import('./pages/LocalVideoConverterPage').then((m) => ({ default: m.LocalVideoConverterPage })))
const VideoToAudioConverterPage = lazy(() => import('./pages/VideoToAudioConverterPage').then((m) => ({ default: m.VideoToAudioConverterPage })))
const VideoQualityEnhancerPage = lazy(() => import('./pages/VideoQualityEnhancerPage').then((m) => ({ default: m.VideoQualityEnhancerPage })))
const PrivacyPolicyPage = lazy(() => import('./pages/PrivacyPolicyPage').then((m) => ({ default: m.PrivacyPolicyPage })))
const TermsPage = lazy(() => import('./pages/TermsPage').then((m) => ({ default: m.TermsPage })))
const AboutPage = lazy(() => import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })))
const ContactPage = lazy(() => import('./pages/ContactPage').then((m) => ({ default: m.ContactPage })))

// Scroll restoration helper
function ScrollToTop() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0)
    } else {
      const id = hash.replace('#', '')
      const el = document.getElementById(id)
      if (el) {
        setTimeout(() => el.scrollIntoView({ behavior: 'smooth' }), 50)
      }
    }
  }, [pathname, hash])

  return null
}

function RouteFallback() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 flex items-center justify-center">
      <div className="glass-surface px-5 py-3 rounded-2xl text-xs font-semibold text-slate-600 dark:text-slate-300">
        Loading creator utility...
      </div>
    </div>
  )
}

function AppContent() {
  const [modalType, setModalType] = useState<ModalType>(null)

  return (
    <div className="relative min-h-screen flex flex-col bg-[#f5f6fa] dark:bg-[#0b0c10] text-slate-800 dark:text-slate-100 transition-colors duration-200 overflow-x-clip">
      {/* Subtle layered Liquid Glass backdrop ambiance (restrained, low-saturation) */}
      <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[920px] h-[440px] rounded-full bg-red-500/[0.06] dark:bg-red-500/[0.08] blur-[140px]" />
        <div className="absolute top-1/2 -left-40 w-[520px] h-[520px] rounded-full bg-slate-400/[0.08] dark:bg-indigo-500/[0.05] blur-[150px]" />
        <div className="absolute bottom-0 -right-32 w-[500px] h-[440px] rounded-full bg-rose-500/[0.04] dark:bg-rose-500/[0.05] blur-[140px]" />
      </div>

      <ScrollToTop />

      {/* Header */}
      <Header />

      {/* Main Routes */}
      <main id="main-content" className="flex-1">
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/tools" element={<ToolsDirectoryPage />} />
            <Route path="/tools/video-enhancer" element={<VideoQualityEnhancerPage />} />
            <Route path="/tools/video-cropper" element={<VideoCropperPage />} />
            <Route path="/tools/image-cropper" element={<ImageCropperPage />} />
            <Route path="/tools/youtube-analyzer" element={<YouTubeLinkAnalyzerPage />} />
            <Route path="/tools/video-converter" element={<LocalVideoConverterPage />} />
            <Route path="/tools/video-to-audio" element={<VideoToAudioConverterPage />} />
            <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="*" element={<HomePage />} />
          </Routes>
        </Suspense>
      </main>

      {/* Footer */}
      <Footer onOpenModal={(type) => setModalType(type)} />

      {/* Legal / Policy Modal */}
      <InfoModal type={modalType} onClose={() => setModalType(null)} />

      {/* Cookie & Advertising Preferences */}
      <CookieConsentBanner />
    </div>
  )
}

export function App() {
  return (
    <ThemeProvider>
      <ConsentProvider>
        <AdSenseProvider>
          <BrowserRouter>
            <AppContent />
          </BrowserRouter>
        </AdSenseProvider>
      </ConsentProvider>
    </ThemeProvider>
  )
}

export default App
