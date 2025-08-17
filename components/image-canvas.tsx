"use client"

import type React from "react"
import { useEffect, useRef, useState, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { Textarea } from "@/components/ui/textarea"
import { Plus, Download, Undo, Redo, Trash2, ChevronUp, ChevronDown, GripVertical } from "lucide-react"
import { FontUploadPanel } from "./font-upload-panel"
import { ImagePropertiesPanel } from "./image-properties-panel"
import { useCustomFonts } from "@/hooks/use-custom-fonts"

interface TextLayer {
  id: string
  text: string
  x: number
  y: number
  fontSize: number
  fontFamily: string
  fontWeight: string
  color: string
  opacity: number
  textAlign: "left" | "center" | "right"
  rotation: number
  width: number
  height: number
}

interface SpacingHint {
  type: "horizontal" | "vertical"
  distance: number
  x1: number
  y1: number
  x2: number
  y2: number
  layerId1: string
  layerId2: string
}

interface ImageCanvasProps {
  backgroundImage: HTMLImageElement
  width: number
  height: number
  fileName?: string
  fileSize?: number
  fileType?: string
}

const GOOGLE_FONTS = [
  "Arial",
  "Helvetica",
  "Times New Roman",
  "Georgia",
  "Verdana",
  "Open Sans",
  "Roboto",
  "Lato",
  "Montserrat",
  "Source Sans Pro",
  "Oswald",
  "Raleway",
  "PT Sans",
  "Ubuntu",
  "Merriweather",
]

const FONT_WEIGHTS = [
  { value: "300", label: "Light" },
  { value: "400", label: "Regular" },
  { value: "500", label: "Medium" },
  { value: "600", label: "Semi Bold" },
  { value: "700", label: "Bold" },
  { value: "800", label: "Extra Bold" },
]

interface AutosaveState {
  textLayers: TextLayer[]
  backgroundImageData?: string
  imageMetadata?: {
    fileName: string
    fileSize: number
    fileType: string
    width: number
    height: number
  }
  customFonts?: Array<{ name: string; family: string; data: string }>
  lastSaved: number
}

export function ImageCanvas({ backgroundImage, width, height, fileName, fileSize, fileType }: ImageCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [textLayers, setTextLayers] = useState<TextLayer[]>([])
  const [selectedLayerIds, setSelectedLayerIds] = useState<string[]>([])
  const [stageScale, setStageScale] = useState(1)
  const [stageSize, setStageSize] = useState({ width: 800, height: 600 })
  const [history, setHistory] = useState<TextLayer[][]>([])
  const [historyIndex, setHistoryIndex] = useState(-1)
  const [isDragging, setIsDragging] = useState(false)
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 })
  const [draggedLayerId, setDraggedLayerId] = useState<string | null>(null)
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null)
  const [isGroupDragging, setIsGroupDragging] = useState(false)
  const [groupDragOffsets, setGroupDragOffsets] = useState<Record<string, { x: number; y: number }>>({})
  const [lastSaved, setLastSaved] = useState<Date | null>(null)
  const [isAutoSaving, setIsAutoSaving] = useState(false)
  const { customFonts } = useCustomFonts()

  const allFonts = [
    ...GOOGLE_FONTS.map((font) => ({ name: font, family: font, isCustom: false })),
    ...customFonts.map((font) => ({ name: font.name, family: font.family, isCustom: true })),
  ]

  const [spacingHints, setSpacingHints] = useState<SpacingHint[]>([])
  const [showSpacingHints, setShowSpacingHints] = useState(false)

  useEffect(() => {
    const CONSTANT_WIDTH = 800
    const aspectRatio = height / width
    const calculatedHeight = CONSTANT_WIDTH * aspectRatio

    const scale = CONSTANT_WIDTH / width

    setStageScale(scale)
    setStageSize({
      width: CONSTANT_WIDTH,
      height: calculatedHeight,
    })
  }, [width, height])

  const saveToLocalStorage = useCallback(async () => {
    if (typeof window === "undefined") return

    setIsAutoSaving(true)
    try {
      // Convert background image to base64 for storage
      let backgroundImageData: string | undefined
      if (backgroundImage) {
        const canvas = document.createElement("canvas")
        canvas.width = backgroundImage.width
        canvas.height = backgroundImage.height
        const ctx = canvas.getContext("2d")
        if (ctx) {
          ctx.drawImage(backgroundImage, 0, 0)
          backgroundImageData = canvas.toDataURL("image/png")
        }
      }

      const autosaveState: AutosaveState = {
        textLayers,
        backgroundImageData,
        imageMetadata: fileName
          ? {
              fileName,
              fileSize: fileSize || 0,
              fileType: fileType || "image/png",
              width,
              height,
            }
          : undefined,
        customFonts: customFonts.map((font) => ({
          name: font.name,
          family: font.family,
          data: font.data,
        })),
        lastSaved: Date.now(),
      }

      localStorage.setItem("image-text-composer-autosave", JSON.stringify(autosaveState))
      setLastSaved(new Date())

      // Also save to a backup slot
      localStorage.setItem("image-text-composer-backup", JSON.stringify(autosaveState))
    } catch (error) {
      console.error("Failed to autosave:", error)
    } finally {
      setIsAutoSaving(false)
    }
  }, [textLayers, backgroundImage, fileName, fileSize, fileType, width, height, customFonts])

  const loadFromLocalStorage = useCallback(() => {
    if (typeof window === "undefined") return null

    try {
      const saved = localStorage.getItem("image-text-composer-autosave")
      if (saved) {
        const autosaveState: AutosaveState = JSON.parse(saved)
        return autosaveState
      }
    } catch (error) {
      console.error("Failed to load autosave:", error)
      // Try backup if main save fails
      try {
        const backup = localStorage.getItem("image-text-composer-backup")
        if (backup) {
          const autosaveState: AutosaveState = JSON.parse(backup)
          return autosaveState
        }
      } catch (backupError) {
        console.error("Failed to load backup:", backupError)
      }
    }
    return null
  }, [])

  useEffect(() => {
    const savedState = loadFromLocalStorage()
    if (savedState && savedState.textLayers && Array.isArray(savedState.textLayers)) {
      setTextLayers(savedState.textLayers)
      setHistory([savedState.textLayers])
      setHistoryIndex(0)
      if (savedState.lastSaved) {
        setLastSaved(new Date(savedState.lastSaved))
      }
    }
  }, [loadFromLocalStorage])

  useEffect(() => {
    if (textLayers.length > 0 || backgroundImage) {
      const timeoutId = setTimeout(() => {
        saveToLocalStorage()
      }, 1000) // Debounce autosave by 1 second

      return () => clearTimeout(timeoutId)
    }
  }, [textLayers, backgroundImage, saveToLocalStorage])

  const calculateSpacingHints = useCallback((movingLayer: TextLayer, otherLayers: TextLayer[]): SpacingHint[] => {
    const hints: SpacingHint[] = []
    const SNAP_THRESHOLD = 20 // pixels

    otherLayers.forEach((otherLayer) => {
      if (otherLayer.id === movingLayer.id) return

      // Calculate horizontal spacing (vertical alignment)
      const horizontalDistance = Math.abs(movingLayer.x - otherLayer.x)
      const verticalOverlap = !(
        movingLayer.y + movingLayer.height < otherLayer.y || otherLayer.y + otherLayer.height < movingLayer.y
      )

      if (horizontalDistance < SNAP_THRESHOLD && verticalOverlap) {
        hints.push({
          type: "horizontal",
          distance: horizontalDistance,
          x1: Math.min(movingLayer.x, otherLayer.x),
          y1: Math.max(movingLayer.y, otherLayer.y),
          x2: Math.max(movingLayer.x, otherLayer.x),
          y2: Math.max(movingLayer.y, otherLayer.y),
          layerId1: movingLayer.id,
          layerId2: otherLayer.id,
        })
      }

      // Calculate vertical spacing (horizontal alignment)
      const verticalDistance = Math.abs(movingLayer.y - otherLayer.y)
      const horizontalOverlap = !(
        movingLayer.x + movingLayer.width < otherLayer.x || otherLayer.x + otherLayer.width < movingLayer.x
      )

      if (verticalDistance < SNAP_THRESHOLD && horizontalOverlap) {
        hints.push({
          type: "vertical",
          distance: verticalDistance,
          x1: Math.max(movingLayer.x, otherLayer.x),
          y1: Math.min(movingLayer.y, otherLayer.y),
          x2: Math.max(movingLayer.x, otherLayer.x),
          y2: Math.max(movingLayer.y, otherLayer.y),
          layerId1: movingLayer.id,
          layerId2: otherLayer.id,
        })
      }

      // Calculate spacing between edges
      const rightToLeft = otherLayer.x - (movingLayer.x + movingLayer.width)
      const leftToRight = movingLayer.x - (otherLayer.x + otherLayer.width)
      const bottomToTop = otherLayer.y - (movingLayer.y + movingLayer.height)
      const topToBottom = movingLayer.y - (otherLayer.y + otherLayer.height)

      // Horizontal edge spacing
      if (Math.abs(rightToLeft) < SNAP_THRESHOLD && verticalOverlap && rightToLeft > 0) {
        hints.push({
          type: "horizontal",
          distance: rightToLeft,
          x1: movingLayer.x + movingLayer.width,
          y1: Math.max(movingLayer.y + movingLayer.height / 2, otherLayer.y + otherLayer.height / 2),
          x2: otherLayer.x,
          y2: Math.max(movingLayer.y + movingLayer.height / 2, otherLayer.y + otherLayer.height / 2),
          layerId1: movingLayer.id,
          layerId2: otherLayer.id,
        })
      }

      if (Math.abs(leftToRight) < SNAP_THRESHOLD && verticalOverlap && leftToRight > 0) {
        hints.push({
          type: "horizontal",
          distance: leftToRight,
          x1: otherLayer.x + otherLayer.width,
          y1: Math.max(movingLayer.y + movingLayer.height / 2, otherLayer.y + otherLayer.height / 2),
          x2: movingLayer.x,
          y2: Math.max(movingLayer.y + movingLayer.height / 2, otherLayer.y + otherLayer.height / 2),
          layerId1: movingLayer.id,
          layerId2: otherLayer.id,
        })
      }

      // Vertical edge spacing
      if (Math.abs(bottomToTop) < SNAP_THRESHOLD && horizontalOverlap && bottomToTop > 0) {
        hints.push({
          type: "vertical",
          distance: bottomToTop,
          x1: Math.max(movingLayer.x + movingLayer.width / 2, otherLayer.x + otherLayer.width / 2),
          y1: movingLayer.y + movingLayer.height,
          x2: Math.max(movingLayer.x + movingLayer.width / 2, otherLayer.x + otherLayer.width / 2),
          y2: otherLayer.y,
          layerId1: movingLayer.id,
          layerId2: otherLayer.id,
        })
      }

      if (Math.abs(topToBottom) < SNAP_THRESHOLD && horizontalOverlap && topToBottom > 0) {
        hints.push({
          type: "vertical",
          distance: topToBottom,
          x1: Math.max(movingLayer.x + movingLayer.width / 2, otherLayer.x + otherLayer.width / 2),
          y1: otherLayer.y + otherLayer.height,
          x2: Math.max(movingLayer.x + movingLayer.width / 2, otherLayer.x + otherLayer.width / 2),
          y2: movingLayer.y,
          layerId1: movingLayer.id,
          layerId2: otherLayer.id,
        })
      }
    })

    return hints
  }, [])

  const renderCanvas = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    ctx.clearRect(0, 0, canvas.width, canvas.height)

    ctx.drawImage(backgroundImage, 0, 0, width, height)

    textLayers.forEach((layer) => {
      ctx.save()

      ctx.translate(layer.x + layer.width / 2, layer.y + layer.height / 2)
      ctx.rotate((layer.rotation * Math.PI) / 180)
      ctx.translate(-layer.width / 2, -layer.height / 2)

      ctx.font = `${layer.fontWeight} ${layer.fontSize}px ${layer.fontFamily}`
      ctx.fillStyle = layer.color
      ctx.globalAlpha = layer.opacity
      ctx.textAlign = layer.textAlign
      ctx.textBaseline = "top"

      const lines = layer.text.split("\n")
      const lineHeight = layer.fontSize * 1.2

      lines.forEach((line, index) => {
        let x = 0
        if (layer.textAlign === "center") x = layer.width / 2
        else if (layer.textAlign === "right") x = layer.width

        ctx.fillText(line, x, index * lineHeight)
      })

      if (selectedLayerIds.includes(layer.id)) {
        ctx.globalAlpha = 1
        ctx.strokeStyle = selectedLayerIds.length > 1 ? "#10b981" : "#3b82f6" // Green for multi-select, blue for single
        ctx.lineWidth = 2 / stageScale
        ctx.setLineDash([5 / stageScale, 5 / stageScale])
        ctx.strokeRect(-2 / stageScale, -2 / stageScale, layer.width + 4 / stageScale, layer.height + 4 / stageScale)
        ctx.setLineDash([])

        if (selectedLayerIds.length > 1) {
          ctx.fillStyle = "#10b981"
          ctx.fillRect(-8 / stageScale, -8 / stageScale, 16 / stageScale, 16 / stageScale)
          ctx.fillStyle = "white"
          ctx.font = `${12 / stageScale}px Arial`
          ctx.textAlign = "center"
          ctx.textBaseline = "middle"
          ctx.fillText(selectedLayerIds.length.toString(), 0, 0)
        }
      }

      ctx.restore()
    })

    if (selectedLayerIds.length > 1) {
      const selectedLayers = textLayers.filter((layer) => selectedLayerIds.includes(layer.id))
      if (selectedLayers.length > 0) {
        const minX = Math.min(...selectedLayers.map((layer) => layer.x))
        const minY = Math.min(...selectedLayers.map((layer) => layer.y))
        const maxX = Math.max(...selectedLayers.map((layer) => layer.x + layer.width))
        const maxY = Math.max(...selectedLayers.map((layer) => layer.y + layer.height))

        ctx.save()
        ctx.strokeStyle = "#10b981"
        ctx.lineWidth = 1
        ctx.setLineDash([10, 5])
        ctx.strokeRect(minX - 5, minY - 5, maxX - minX + 10, maxY - minY + 10)
        ctx.setLineDash([])
        ctx.restore()
      }
    }

    if (showSpacingHints && spacingHints.length > 0) {
      ctx.save()
      ctx.strokeStyle = "#ef4444"
      ctx.fillStyle = "#ef4444"
      ctx.lineWidth = 1
      ctx.setLineDash([])
      ctx.font = "12px Arial"
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"

      spacingHints.forEach((hint) => {
        // Draw the spacing line
        ctx.beginPath()
        ctx.moveTo(hint.x1, hint.y1)
        ctx.lineTo(hint.x2, hint.y2)
        ctx.stroke()

        // Draw end caps
        const capSize = 4
        if (hint.type === "horizontal") {
          // Vertical caps for horizontal spacing
          ctx.beginPath()
          ctx.moveTo(hint.x1, hint.y1 - capSize)
          ctx.lineTo(hint.x1, hint.y1 + capSize)
          ctx.stroke()

          ctx.beginPath()
          ctx.moveTo(hint.x2, hint.y2 - capSize)
          ctx.lineTo(hint.x2, hint.y2 + capSize)
          ctx.stroke()
        } else {
          // Horizontal caps for vertical spacing
          ctx.beginPath()
          ctx.moveTo(hint.x1 - capSize, hint.y1)
          ctx.lineTo(hint.x1 + capSize, hint.y1)
          ctx.stroke()

          ctx.beginPath()
          ctx.moveTo(hint.x2 - capSize, hint.y2)
          ctx.lineTo(hint.x2 + capSize, hint.y2)
          ctx.stroke()
        }

        // Draw distance label
        const midX = (hint.x1 + hint.x2) / 2
        const midY = (hint.y1 + hint.y2) / 2
        const distance = Math.round(hint.distance)

        // Background for text
        const textMetrics = ctx.measureText(`${distance}px`)
        const textWidth = textMetrics.width + 8
        const textHeight = 16

        ctx.fillStyle = "rgba(239, 68, 68, 0.9)"
        ctx.fillRect(midX - textWidth / 2, midY - textHeight / 2, textWidth, textHeight)

        // Text
        ctx.fillStyle = "white"
        ctx.fillText(`${distance}px`, midX, midY)
      })

      ctx.restore()
    }
  }, [backgroundImage, width, height, textLayers, selectedLayerIds, stageScale, showSpacingHints, spacingHints])

  useEffect(() => {
    renderCanvas()
  }, [renderCanvas])

  const addTextLayer = () => {
    const newLayer: TextLayer = {
      id: Date.now().toString(),
      text: "New Text",
      x: width / 2 - 50,
      y: height / 2 - 20,
      fontSize: 32,
      fontFamily: "Arial",
      fontWeight: "400",
      color: "#000000",
      opacity: 1,
      textAlign: "left",
      rotation: 0,
      width: 100,
      height: 40,
    }

    const newLayers = [...textLayers, newLayer]
    setTextLayers(newLayers)
    setSelectedLayerIds([newLayer.id])
    addToHistory(newLayers)
  }

  const updateSelectedLayers = (updates: Partial<TextLayer>) => {
    if (selectedLayerIds.length === 0) return

    const newLayers = textLayers.map((layer) =>
      selectedLayerIds.includes(layer.id) ? { ...layer, ...updates } : layer,
    )
    setTextLayers(newLayers)
    addToHistory(newLayers)
  }

  const deleteSelectedLayers = () => {
    if (selectedLayerIds.length === 0) return

    const newLayers = textLayers.filter((layer) => !selectedLayerIds.includes(layer.id))
    setTextLayers(newLayers)
    setSelectedLayerIds([])
    addToHistory(newLayers)
  }

  const addToHistory = (layers: TextLayer[]) => {
    const newHistory = history.slice(0, historyIndex + 1)
    newHistory.push([...layers])
    if (newHistory.length > 20) {
      newHistory.shift()
    } else {
      setHistoryIndex(historyIndex + 1)
    }
    setHistory(newHistory)
  }

  const undo = () => {
    if (historyIndex > 0) {
      setHistoryIndex(historyIndex - 1)
      setTextLayers([...history[historyIndex - 1]])
    }
  }

  const redo = () => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex(historyIndex + 1)
      setTextLayers([...history[historyIndex + 1]])
    }
  }

  const exportImage = () => {
    const exportCanvas = document.createElement("canvas")
    exportCanvas.width = width
    exportCanvas.height = height
    const ctx = exportCanvas.getContext("2d")

    if (!ctx) return

    ctx.drawImage(backgroundImage, 0, 0, width, height)

    textLayers.forEach((layer) => {
      ctx.save()

      ctx.translate(layer.x + layer.width / 2, layer.y + layer.height / 2)
      ctx.rotate((layer.rotation * Math.PI) / 180)
      ctx.translate(-layer.width / 2, -layer.height / 2)

      ctx.font = `${layer.fontWeight} ${layer.fontSize}px ${layer.fontFamily}`
      ctx.fillStyle = layer.color
      ctx.globalAlpha = layer.opacity
      ctx.textAlign = layer.textAlign
      ctx.textBaseline = "top"

      const lines = layer.text.split("\n")
      const lineHeight = layer.fontSize * 1.2

      lines.forEach((line, index) => {
        let x = 0
        if (layer.textAlign === "center") x = layer.width / 2
        else if (layer.textAlign === "right") x = layer.width

        ctx.fillText(line, x, index * lineHeight)
      })

      ctx.restore()
    })

    const link = document.createElement("a")
    link.download = "image-with-text.png"
    link.href = exportCanvas.toDataURL("image/png")
    link.click()
  }

  const handleMouseDown = (e: React.MouseEvent) => {
    const canvas = canvasRef.current
    if (!canvas) return

    const rect = canvas.getBoundingClientRect()
    const x = (e.clientX - rect.left) / stageScale
    const y = (e.clientY - rect.top) / stageScale

    // Check if clicking on an existing layer
    for (let i = textLayers.length - 1; i >= 0; i--) {
      const layer = textLayers[i]
      if (x >= layer.x && x <= layer.x + layer.width && y >= layer.y && y <= layer.y + layer.height) {
        if (e.ctrlKey || e.metaKey) {
          // Ctrl+click for multi-select
          if (selectedLayerIds.includes(layer.id)) {
            setSelectedLayerIds(selectedLayerIds.filter((id) => id !== layer.id))
          } else {
            setSelectedLayerIds([...selectedLayerIds, layer.id])
          }
        } else if (selectedLayerIds.includes(layer.id) && selectedLayerIds.length > 1) {
          // Clicking on already selected layer in multi-select - start group drag
          setIsGroupDragging(true)
          const offsets: Record<string, { x: number; y: number }> = {}
          selectedLayerIds.forEach((id) => {
            const selectedLayer = textLayers.find((l) => l.id === id)
            if (selectedLayer) {
              offsets[id] = { x: x - selectedLayer.x, y: y - selectedLayer.y }
            }
          })
          setGroupDragOffsets(offsets)
        } else {
          // Single select
          setSelectedLayerIds([layer.id])
          setIsDragging(true)
          setDragOffset({ x: x - layer.x, y: y - layer.y })
        }
        return
      }
    }

    // Clicked on empty space - clear selection
    setSelectedLayerIds([])
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    const canvas = canvasRef.current
    if (!canvas) return

    const rect = canvas.getBoundingClientRect()
    const x = (e.clientX - rect.left) / stageScale
    const y = (e.clientY - rect.top) / stageScale

    if (isGroupDragging && selectedLayerIds.length > 1) {
      // Group drag - move all selected layers
      const newLayers = textLayers.map((layer) => {
        if (selectedLayerIds.includes(layer.id) && groupDragOffsets[layer.id]) {
          const offset = groupDragOffsets[layer.id]
          return {
            ...layer,
            x: x - offset.x,
            y: y - offset.y,
          }
        }
        return layer
      })
      setTextLayers(newLayers)
    } else if (isDragging && selectedLayerIds.length === 1) {
      // Single layer drag
      const newX = x - dragOffset.x
      const newY = y - dragOffset.y

      // Create a temporary layer with new position for hint calculation
      const movingLayer = textLayers.find((layer) => layer.id === selectedLayerIds[0])
      if (movingLayer) {
        const tempLayer = { ...movingLayer, x: newX, y: newY }
        const otherLayers = textLayers.filter((layer) => layer.id !== selectedLayerIds[0])
        const hints = calculateSpacingHints(tempLayer, otherLayers)

        setSpacingHints(hints)
        setShowSpacingHints(true)
      }

      updateSelectedLayers({
        x: newX,
        y: newY,
      })
    }
  }

  const handleMouseUp = () => {
    if (isGroupDragging || isDragging) {
      addToHistory(textLayers)
    }
    setIsDragging(false)
    setIsGroupDragging(false)
    setGroupDragOffsets({})
    setShowSpacingHints(false)
    setSpacingHints([])
  }

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isEditingText =
        document.activeElement?.tagName === "TEXTAREA" ||
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.getAttribute("contenteditable") === "true"

      if (e.key === "a" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault()
        setSelectedLayerIds(textLayers.map((layer) => layer.id))
      }
      if (e.key === "Escape") {
        setSelectedLayerIds([])
      }
      if ((e.key === "Delete" || e.key === "Backspace") && !isEditingText) {
        if (selectedLayerIds.length > 0) {
          deleteSelectedLayers()
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [selectedLayerIds, textLayers])

  const moveLayerUp = (layerId: string) => {
    const currentIndex = textLayers.findIndex((layer) => layer.id === layerId)
    if (currentIndex > 0) {
      const newLayers = [...textLayers]
      const [movedLayer] = newLayers.splice(currentIndex, 1)
      newLayers.splice(currentIndex - 1, 0, movedLayer)
      setTextLayers(newLayers)
      addToHistory(newLayers)
    }
  }

  const moveLayerDown = (layerId: string) => {
    const currentIndex = textLayers.findIndex((layer) => layer.id === layerId)
    if (currentIndex < textLayers.length - 1) {
      const newLayers = [...textLayers]
      const [movedLayer] = newLayers.splice(currentIndex, 1)
      newLayers.splice(currentIndex + 1, 0, movedLayer)
      setTextLayers(newLayers)
      addToHistory(newLayers)
    }
  }

  const moveLayerToPosition = (layerId: string, newIndex: number) => {
    const currentIndex = textLayers.findIndex((layer) => layer.id === layerId)
    if (currentIndex !== -1 && newIndex !== currentIndex) {
      const newLayers = [...textLayers]
      const [movedLayer] = newLayers.splice(currentIndex, 1)
      newLayers.splice(newIndex, 0, movedLayer)
      setTextLayers(newLayers)
      addToHistory(newLayers)
    }
  }

  const handleLayerDragStart = (e: React.DragEvent, layerId: string) => {
    setDraggedLayerId(layerId)
    e.dataTransfer.effectAllowed = "move"
  }

  const handleLayerDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = "move"
    setDragOverIndex(index)
  }

  const handleLayerDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault()
    if (draggedLayerId) {
      moveLayerToPosition(draggedLayerId, dropIndex)
    }
    setDraggedLayerId(null)
    setDragOverIndex(null)
  }

  const handleLayerDragEnd = () => {
    setDraggedLayerId(null)
    setDragOverIndex(null)
  }

  const selectedLayer =
    selectedLayerIds.length === 1 ? textLayers.find((layer) => layer.id === selectedLayerIds[0]) : null

  const handleManualSave = useCallback(() => {
    saveToLocalStorage()
  }, [saveToLocalStorage])

  const clearAutosave = useCallback(() => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("image-text-composer-autosave")
      localStorage.removeItem("image-text-composer-backup")
      setLastSaved(null)
    }
  }, [])

  return (
    <div className="flex gap-6">
      <div className="flex-1">
        <div className="mb-4 flex gap-2">
          <Button onClick={addTextLayer} size="sm">
            <Plus className="w-4 h-4 mr-2" />
            Add Text
          </Button>
          <Button onClick={undo} disabled={historyIndex <= 0} variant="outline" size="sm">
            <Undo className="w-4 h-4" />
          </Button>
          <Button onClick={redo} disabled={historyIndex >= history.length - 1} variant="outline" size="sm">
            <Redo className="w-4 h-4" />
          </Button>
          <Button onClick={exportImage} variant="outline" size="sm">
            <Download className="w-4 h-4 mr-2" />
            Export PNG
          </Button>
          {selectedLayerIds.length > 1 && (
            <div className="flex items-center gap-2 ml-4 px-3 py-1 bg-green-100 text-green-800 rounded-md text-sm">
              <span>{selectedLayerIds.length} layers selected</span>
              <Button onClick={deleteSelectedLayers} variant="destructive" size="sm">
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          )}
        </div>

        <div ref={containerRef} className="flex justify-center">
          <div
            className="border border-border rounded-lg overflow-hidden bg-white relative"
            style={{
              width: stageSize.width,
              height: stageSize.height,
              boxShadow: "0 4px 12px rgba(0, 0, 0, 0.1)",
            }}
          >
            <canvas
              ref={canvasRef}
              width={width}
              height={height}
              style={{
                width: stageSize.width,
                height: stageSize.height,
                cursor: isDragging || isGroupDragging ? "grabbing" : "grab",
              }}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
            />
          </div>
        </div>

        <div className="mt-2 text-xs text-muted-foreground text-center">
          💡 Hold Ctrl/Cmd + click to multi-select • Ctrl/Cmd + A to select all • Drag selected layers to move as group
        </div>
      </div>

      <div className="w-80 space-y-4">
        <FontUploadPanel
          onFontSelect={(fontFamily) => {
            if (selectedLayer) {
              updateSelectedLayers({ fontFamily })
            }
          }}
        />

        <Card className="p-4 bg-gradient-to-br from-slate-50 to-slate-100 border-slate-200">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-700">Autosave</h3>
              {isAutoSaving && (
                <div className="flex items-center gap-2 text-xs text-indigo-600">
                  <div className="w-2 h-2 bg-indigo-600 rounded-full animate-pulse"></div>
                  Saving...
                </div>
              )}
            </div>

            {lastSaved && <p className="text-xs text-slate-500">Last saved: {lastSaved.toLocaleTimeString()}</p>}

            <div className="flex gap-2">
              <Button
                onClick={handleManualSave}
                size="sm"
                variant="outline"
                className="flex-1 text-xs bg-transparent"
                disabled={isAutoSaving}
              >
                Save Now
              </Button>
              <Button
                onClick={clearAutosave}
                size="sm"
                variant="outline"
                className="flex-1 text-xs text-red-600 hover:text-red-700 bg-transparent"
              >
                Clear Save
              </Button>
            </div>
          </div>
        </Card>

        {backgroundImage && (
          <ImagePropertiesPanel
            width={width}
            height={height}
            fileName={fileName}
            fileSize={fileSize}
            fileType={fileType}
          />
        )}

        <Card className="p-4">
          <h3 className="font-semibold mb-4">Text Properties</h3>

          {selectedLayerIds.length === 0 && (
            <p className="text-muted-foreground text-sm">Select a text layer to edit properties</p>
          )}

          {selectedLayerIds.length > 1 && (
            <div className="space-y-4">
              <div className="p-3 bg-green-50 border border-green-200 rounded-md">
                <p className="text-sm text-green-800 font-medium">{selectedLayerIds.length} layers selected</p>
                <p className="text-xs text-green-600 mt-1">
                  Group transforms: drag to move together, or use controls below to modify all selected layers
                </p>
              </div>

              <div>
                <Label htmlFor="group-font-family">Font Family (All Selected)</Label>
                <Select onValueChange={(value) => updateSelectedLayers({ fontFamily: value })}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Change font for all selected" />
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    <div className="px-2 py-1 text-xs font-medium text-muted-foreground">Google Fonts</div>
                    {GOOGLE_FONTS.map((font) => (
                      <SelectItem key={font} value={font}>
                        <span style={{ fontFamily: font }}>{font}</span>
                      </SelectItem>
                    ))}

                    {customFonts.length > 0 && (
                      <>
                        <div className="px-2 py-1 text-xs font-medium text-muted-foreground border-t mt-1 pt-2">
                          Custom Fonts
                        </div>
                        {customFonts.map((font) => (
                          <SelectItem key={font.id} value={font.family}>
                            <span style={{ fontFamily: font.family }}>{font.name}</span>
                          </SelectItem>
                        ))}
                      </>
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="group-color">Color (All Selected)</Label>
                <Input
                  id="group-color"
                  type="color"
                  onChange={(e) => updateSelectedLayers({ color: e.target.value })}
                  className="mt-1 h-10"
                />
              </div>

              <div>
                <Label htmlFor="group-opacity">Opacity (All Selected)</Label>
                <Slider
                  onValueChange={([value]) => updateSelectedLayers({ opacity: value })}
                  min={0}
                  max={1}
                  step={0.01}
                  className="mt-2"
                />
              </div>

              <Button onClick={deleteSelectedLayers} variant="destructive" size="sm" className="w-full">
                <Trash2 className="w-4 h-4 mr-2" />
                Delete All Selected Layers
              </Button>
            </div>
          )}

          {selectedLayer && (
            <div className="space-y-4">
              <div>
                <Label htmlFor="text-content">Text Content</Label>
                <Textarea
                  id="text-content"
                  value={selectedLayer.text}
                  onChange={(e) => updateSelectedLayers({ text: e.target.value })}
                  className="mt-1 border-2 border-indigo-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition-colors"
                  rows={3}
                />
              </div>

              <div>
                <Label htmlFor="font-family">Font Family</Label>
                <Select
                  value={selectedLayer.fontFamily}
                  onValueChange={(value) => updateSelectedLayers({ fontFamily: value })}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    <div className="px-2 py-1 text-xs font-medium text-muted-foreground">Google Fonts</div>
                    {GOOGLE_FONTS.map((font) => (
                      <SelectItem key={font} value={font}>
                        <span style={{ fontFamily: font }}>{font}</span>
                      </SelectItem>
                    ))}

                    {customFonts.length > 0 && (
                      <>
                        <div className="px-2 py-1 text-xs font-medium text-muted-foreground border-t mt-1 pt-2">
                          Custom Fonts
                        </div>
                        {customFonts.map((font) => (
                          <SelectItem key={font.id} value={font.family}>
                            <span style={{ fontFamily: font.family }}>{font.name}</span>
                          </SelectItem>
                        ))}
                      </>
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="font-size">Font Size: {selectedLayer.fontSize}px</Label>
                <Slider
                  value={[selectedLayer.fontSize]}
                  onValueChange={([value]) => updateSelectedLayers({ fontSize: value })}
                  min={12}
                  max={120}
                  step={1}
                  className="mt-2"
                />
              </div>

              <div>
                <Label htmlFor="font-weight">Font Weight</Label>
                <Select
                  value={selectedLayer.fontWeight}
                  onValueChange={(value) => updateSelectedLayers({ fontWeight: value })}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {FONT_WEIGHTS.map((weight) => (
                      <SelectItem key={weight.value} value={weight.value}>
                        {weight.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="text-color">Color</Label>
                <Input
                  id="text-color"
                  type="color"
                  value={selectedLayer.color}
                  onChange={(e) => updateSelectedLayers({ color: e.target.value })}
                  className="mt-1 h-10"
                />
              </div>

              <div>
                <Label htmlFor="opacity">Opacity: {Math.round(selectedLayer.opacity * 100)}%</Label>
                <Slider
                  value={[selectedLayer.opacity]}
                  onValueChange={([value]) => updateSelectedLayers({ opacity: value })}
                  min={0}
                  max={1}
                  step={0.01}
                  className="mt-2"
                />
              </div>

              <div>
                <Label htmlFor="text-align">Text Alignment</Label>
                <Select
                  value={selectedLayer.textAlign}
                  onValueChange={(value: "left" | "center" | "right") => updateSelectedLayers({ textAlign: value })}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="left">Left</SelectItem>
                    <SelectItem value="center">Center</SelectItem>
                    <SelectItem value="right">Right</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="rotation">Rotation: {selectedLayer.rotation}°</Label>
                <Slider
                  value={[selectedLayer.rotation]}
                  onValueChange={([value]) => updateSelectedLayers({ rotation: value })}
                  min={-180}
                  max={180}
                  step={1}
                  className="mt-2"
                />
              </div>

              <Button onClick={deleteSelectedLayers} variant="destructive" size="sm" className="w-full">
                <Trash2 className="w-4 h-4 mr-2" />
                Delete Layer
              </Button>
            </div>
          )}

          {textLayers.length > 0 && (
            <div className="mt-6">
              <h4 className="font-medium mb-2">
                Layers ({textLayers.length})
                <span className="text-xs text-muted-foreground ml-2">Top layers appear in front</span>
              </h4>
              <div className="space-y-1">
                {textLayers.map((layer, index) => (
                  <div
                    key={layer.id}
                    draggable
                    onDragStart={(e) => handleLayerDragStart(e, layer.id)}
                    onDragOver={(e) => handleLayerDragOver(e, index)}
                    onDrop={(e) => handleLayerDrop(e, index)}
                    onDragEnd={handleLayerDragEnd}
                    className={`group relative p-2 rounded text-sm transition-all duration-200 ${
                      selectedLayerIds.includes(layer.id)
                        ? selectedLayerIds.length > 1
                          ? "bg-green-500 text-white"
                          : "bg-primary text-primary-foreground"
                        : "bg-muted hover:bg-muted/80"
                    } ${dragOverIndex === index ? "ring-2 ring-primary ring-offset-1" : ""} ${
                      draggedLayerId === layer.id ? "opacity-50 scale-95" : ""
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <GripVertical className="w-3 h-3 opacity-50 cursor-grab active:cursor-grabbing" />

                      <div
                        className="flex-1 cursor-pointer"
                        onClick={(e) => {
                          if (e.ctrlKey || e.metaKey) {
                            if (selectedLayerIds.includes(layer.id)) {
                              setSelectedLayerIds(selectedLayerIds.filter((id) => id !== layer.id))
                            } else {
                              setSelectedLayerIds([...selectedLayerIds, layer.id])
                            }
                          } else {
                            setSelectedLayerIds([layer.id])
                          }
                        }}
                      >
                        <div className="font-medium truncate">{layer.text.split("\n")[0] || "Empty Text"}</div>
                        <div className="text-xs opacity-70">
                          {layer.fontFamily} • {layer.fontSize}px
                          <span className="ml-2 px-1 py-0.5 bg-black/10 rounded text-[10px]">
                            Layer {textLayers.length - index}
                          </span>
                          {selectedLayerIds.includes(layer.id) && selectedLayerIds.length > 1 && (
                            <span className="ml-1 px-1 py-0.5 bg-white/20 rounded text-[10px]">Selected</span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-5 w-5 p-0"
                          onClick={(e) => {
                            e.stopPropagation()
                            moveLayerUp(layer.id)
                          }}
                          disabled={index === 0}
                        >
                          <ChevronUp className="w-3 h-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-5 w-5 p-0"
                          onClick={(e) => {
                            e.stopPropagation()
                            moveLayerDown(layer.id)
                          }}
                          disabled={index === textLayers.length - 1}
                        >
                          <ChevronDown className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-2 text-xs text-muted-foreground">💡 Drag layers to reorder, or use arrow buttons</div>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
