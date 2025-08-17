import { Card } from "@/components/ui/card"
import { Label } from "@/components/ui/label"

interface ImagePropertiesPanelProps {
  width: number
  height: number
  fileName?: string
  fileSize?: number
  fileType?: string
}

export function ImagePropertiesPanel({ width, height, fileName, fileSize, fileType }: ImagePropertiesPanelProps) {
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes"
    const k = 1024
    const sizes = ["Bytes", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
  }

  const getAspectRatio = (width: number, height: number) => {
    const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b))
    const divisor = gcd(width, height)
    return `${width / divisor}:${height / divisor}`
  }

  return (
    <Card className="p-4">
      <h3 className="font-semibold mb-4">Image Properties</h3>

      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label className="text-xs text-muted-foreground">Dimensions</Label>
            <p className="text-sm font-medium">
              {width} × {height}px
            </p>
          </div>

          <div>
            <Label className="text-xs text-muted-foreground">Aspect Ratio</Label>
            <p className="text-sm font-medium">{getAspectRatio(width, height)}</p>
          </div>
        </div>

        {fileName && (
          <div>
            <Label className="text-xs text-muted-foreground">File Name</Label>
            <p className="text-sm font-medium truncate" title={fileName}>
              {fileName}
            </p>
          </div>
        )}

        {fileType && (
          <div>
            <Label className="text-xs text-muted-foreground">File Type</Label>
            <p className="text-sm font-medium uppercase">{fileType.replace("image/", "")}</p>
          </div>
        )}

        {fileSize && (
          <div>
            <Label className="text-xs text-muted-foreground">File Size</Label>
            <p className="text-sm font-medium">{formatFileSize(fileSize)}</p>
          </div>
        )}
      </div>
    </Card>
  )
}
