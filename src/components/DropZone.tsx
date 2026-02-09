import React, { useState, useCallback } from 'react'

interface DropZoneProps {
    onLinkGenerated: (link: string, filePath: string) => void
}

export function DropZone({ onLinkGenerated }: DropZoneProps) {
    const [isDragging, setIsDragging] = useState(false)
    const [mode, setMode] = useState<'open' | 'reveal'>('open')
    const fileInputRef = React.useRef<HTMLInputElement>(null)

    const handleDragEnter = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
        setIsDragging(true)
    }, [])

    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
        setIsDragging(true)
    }, [])

    const handleDragLeave = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
        setIsDragging(false)
    }, [])

    const processFile = useCallback((file: File) => {
        let filePath = ''

        // Try to get path from Electron exposed API (via preload)
        // @ts-ignore
        if (window.electron && window.electron.getPathForFile) {
            // @ts-ignore
            filePath = window.electron.getPathForFile(file)
        }
        // Fallback for older electron versions or dev environment if nodeIntegration (not recommended but checks existing props)
        else if ('path' in file) {
            // @ts-ignore
            filePath = file.path
        }

        if (filePath) {
            const payload = JSON.stringify({
                action: mode,
                path: filePath
            })

            // Encode to Base64, then URI encode to handle + and / chars
            const encoded = encodeURIComponent(btoa(unescape(encodeURIComponent(payload))))
            const link = `http://localhost:54321/open?payload=${encoded}`

            onLinkGenerated(link, filePath)

            // Extract file/folder name for display
            const fileName = filePath.split('\\').pop() || filePath.split('/').pop() || 'File'

            // Copy as rich HTML so Notion shows file name, with plain text fallback
            const htmlContent = `<a href="${link}">${fileName}</a>`
            const plainText = link

            try {
                const clipboardItem = new ClipboardItem({
                    'text/html': new Blob([htmlContent], { type: 'text/html' }),
                    'text/plain': new Blob([plainText], { type: 'text/plain' })
                })
                navigator.clipboard.write([clipboardItem])
            } catch (e) {
                // Fallback for older browsers
                navigator.clipboard.writeText(link)
            }
        } else {
            console.error('Could not determine file path', file)
            alert('Could not determine the local path of this file. Ensure you are running in the Electron app.')
        }
    }, [mode, onLinkGenerated])

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
        setIsDragging(false)

        const files = Array.from(e.dataTransfer.files)
        if (files.length > 0) {
            processFile(files[0])
        }
    }, [processFile])

    const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            processFile(e.target.files[0])
        }
        // Reset value to allow selecting same file again
        if (fileInputRef.current) fileInputRef.current.value = ''
    }, [processFile])

    return (
        <div className="flex flex-col items-center gap-6 w-full max-w-md">
            <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                onChange={handleFileInput}
            />

            {/* Toggle */}
            <div className="flex bg-gray-800 p-1 rounded-lg">
                <button
                    onClick={() => setMode('open')}
                    className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${mode === 'open'
                        ? 'bg-blue-600 text-white shadow-lg'
                        : 'text-gray-400 hover:text-white'
                        }`}
                >
                    Open File
                </button>
                <button
                    onClick={() => setMode('reveal')}
                    className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${mode === 'reveal'
                        ? 'bg-blue-600 text-white shadow-lg'
                        : 'text-gray-400 hover:text-white'
                        }`}
                >
                    Show in Folder
                </button>
            </div>

            {/* Drop Area */}
            <div
                onDragEnter={handleDragEnter}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`
          w-full aspect-video rounded-xl border-2 border-dashed flex flex-col items-center justify-center transition-all duration-300 cursor-pointer
          ${isDragging
                        ? 'border-blue-500 bg-blue-500/10 scale-105 shadow-[0_0_30px_rgba(59,130,246,0.5)]'
                        : 'border-gray-700 bg-gray-800/50 hover:border-gray-500 hover:bg-gray-800'
                    }
        `}
            >
                <svg
                    className={`w-16 h-16 mb-4 transition-colors ${isDragging ? 'text-blue-400' : 'text-gray-500'}`}
                    fill="none" viewBox="0 0 24 24" stroke="currentColor"
                >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                <p className={`text-lg font-medium ${isDragging ? 'text-blue-300' : 'text-gray-400'}`}>
                    {isDragging ? 'Drop it like it\'s hot!' : 'Drop files or Click to Browse'}
                </p>
                <p className="text-sm text-gray-500 mt-2">
                    Generates a Notion-ready link
                </p>
            </div>
        </div>
    )
}
