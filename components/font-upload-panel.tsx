"use client"

import type React from "react"
import { useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Upload, Trash2, Loader2 } from "lucide-react"
import { useCustomFonts } from "@/hooks/use-custom-fonts"

interface FontUploadPanelProps {
  onFontSelect?: (fontFamily: string) => void
}

export function FontUploadPanel({ onFontSelect }: FontUploadPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { customFonts, loadingFonts, uploadFont, deleteFont } = useCustomFonts()

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files
    if (!files || files.length === 0) return

    for (const file of Array.from(files)) {
      await uploadFont(file)
    }

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  const handleUploadClick = () => {
    fileInputRef.current?.click()
  }

  return (
    <Card className="p-4">
      <div className="space-y-4">
        <div>
          <Label className="text-sm font-medium">Custom Fonts</Label>
          <p className="text-xs text-muted-foreground mt-1">Upload TTF, OTF, WOFF, or WOFF2 font files</p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2"
          multiple
          onChange={handleFileSelect}
          className="hidden"
        />

        <Button
          onClick={handleUploadClick}
          variant="outline"
          size="sm"
          className="w-full bg-transparent"
          disabled={loadingFonts.size > 0}
        >
          {loadingFonts.size > 0 ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Uploading...
            </>
          ) : (
            <>
              <Upload className="w-4 h-4 mr-2" />
              Upload Fonts
            </>
          )}
        </Button>

        {customFonts.length > 0 && (
          <div className="space-y-2">
            <Label className="text-xs font-medium text-muted-foreground">Uploaded Fonts ({customFonts.length})</Label>
            <div className="space-y-1 max-h-32 overflow-y-auto">
              {customFonts.map((font) => (
                <div
                  key={font.id}
                  className="flex items-center justify-between p-2 rounded bg-muted/50 hover:bg-muted transition-colors"
                >
                  <div className="flex-1 cursor-pointer" onClick={() => onFontSelect?.(font.family)}>
                    <div className="text-sm font-medium truncate" style={{ fontFamily: font.family }}>
                      {font.name}
                    </div>
                    <div className="text-xs text-muted-foreground">{font.format.toUpperCase()}</div>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-6 w-6 p-0 text-destructive hover:text-destructive"
                    onClick={(e) => {
                      e.stopPropagation()
                      deleteFont(font.id)
                    }}
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="text-xs text-muted-foreground">💡 Click on uploaded fonts to use them in your text layers</div>
      </div>
    </Card>
  )
}
