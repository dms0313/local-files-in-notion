import { useState, useEffect } from 'react'
import { DropZone } from './components/DropZone'

function App() {
  const [lastLink, setLastLink] = useState<{ link: string, path: string } | null>(null)

  useEffect(() => {
    // Prevent default behavior for drag and drop globally to avoid opening files in the window
    const preventDefault = (e: DragEvent) => {
      e.preventDefault()
      e.stopPropagation()
    }

    window.addEventListener('dragover', preventDefault)
    window.addEventListener('drop', preventDefault)

    return () => {
      window.removeEventListener('dragover', preventDefault)
      window.removeEventListener('drop', preventDefault)
    }
  }, [])

  const handleLinkGenerated = (link: string, path: string) => {
    setLastLink({ link, path })
  }

  return (
    <div className="h-screen w-screen flex flex-col items-center justify-center bg-gray-900 text-white relative overflow-hidden">

      <div className="z-10 flex flex-col items-center w-full max-w-2xl px-4">
        <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
          Notion Local Linker
        </h1>
        <p className="text-gray-400 mb-8">Link local files in Notion seamlessly</p>

        <DropZone onLinkGenerated={handleLinkGenerated} />

        {/* History / Last Link Display */}
        {lastLink && (
          <div className="mt-8 p-4 bg-gray-800 rounded-lg w-full max-w-md border border-gray-700 animate-fade-in-up">
            <div className="text-xs text-gray-500 uppercase tracking-wider mb-1">Generated Link</div>
            <div className="flex items-center justify-between gap-2">
              <code className="text-sm text-blue-300 truncate font-mono bg-black/30 p-2 rounded flex-1">
                {lastLink.link}
              </code>
              <span className="text-xs text-green-400 font-medium whitespace-nowrap px-2">
                Copied!
              </span>
            </div>
            <div className="mt-2 text-xs text-gray-500 truncate">
              Target: <span className="text-gray-300 font-medium">{lastLink.path.split('\\').pop() || lastLink.path.split('/').pop()}</span>
            </div>
            <div className="mt-1 text-xs text-gray-600 truncate">
              {lastLink.path}
            </div>
          </div>
        )}
      </div>

      {/* Background decorations */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl translate-x-1/2 translate-y-1/2"></div>
      </div>

    </div>
  )
}

export default App

