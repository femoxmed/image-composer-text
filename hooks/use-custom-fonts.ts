"use client"

import { useEffect } from "react"

import { useState } from "react"

export interface CustomFont {
  id: string
  name: string
  family: string
  data: string // base64 encoded font data
  format: "truetype" | "opentype" | "woff" | "woff2"
}

export function useCustomFonts() {
  const [customFonts, setCustomFonts] = useState<CustomFont[]>([])
  const [loadingFonts, setLoadingFonts] = useState<Set<string>>(new Set())

  // Load custom fonts from localStorage on mount
  useEffect(() => {
    const savedFonts = localStorage.getItem("custom-fonts")
    if (savedFonts) {
      try {
        const fonts: CustomFont[] = JSON.parse(savedFonts)
        setCustomFonts(fonts)

        // Re-register fonts in the browser
        fonts.forEach((font) => {
          registerFont(font)
        })
      } catch (error) {
        console.error("Failed to load custom fonts:", error)
      }
    }
  }, [])

  // Save custom fonts to localStorage
  useEffect(() => {
    if (customFonts.length > 0) {
      localStorage.setItem("custom-fonts", JSON.stringify(customFonts))
    }
  }, [customFonts])

  const registerFont = async (font: CustomFont) => {
    try {
      const fontFace = new FontFace(font.family, `url(${font.data})`, {
        style: "normal",
        weight: "normal",
      })

      await fontFace.load()
      document.fonts.add(fontFace)
    } catch (error) {
      console.error(`Failed to register font ${font.name}:`, error)
    }
  }

  const uploadFont = async (file: File): Promise<boolean> => {
    const fontId = `custom-${Date.now()}`
    setLoadingFonts((prev) => new Set(prev).add(fontId))

    try {
      // Validate file type
      const validTypes = [
        "font/ttf",
        "font/otf",
        "font/woff",
        "font/woff2",
        "application/font-woff",
        "application/x-font-ttf",
        "application/x-font-opentype",
      ]
      const validExtensions = [".ttf", ".otf", ".woff", ".woff2"]

      const isValidType =
        validTypes.includes(file.type) || validExtensions.some((ext) => file.name.toLowerCase().endsWith(ext))

      if (!isValidType) {
        throw new Error("Invalid font file type. Please upload TTF, OTF, WOFF, or WOFF2 files.")
      }

      // Convert file to base64
      const arrayBuffer = await file.arrayBuffer()
      const base64 = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)))
      const dataUrl = `data:${file.type || "font/truetype"};base64,${base64}`

      // Determine format
      let format: CustomFont["format"] = "truetype"
      if (file.name.toLowerCase().endsWith(".otf")) format = "opentype"
      else if (file.name.toLowerCase().endsWith(".woff2")) format = "woff2"
      else if (file.name.toLowerCase().endsWith(".woff")) format = "woff"

      // Create font family name from filename
      const fontName = file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ")
      const fontFamily = `Custom-${fontName.replace(/\s+/g, "")}`

      const customFont: CustomFont = {
        id: fontId,
        name: fontName,
        family: fontFamily,
        data: dataUrl,
        format,
      }

      // Register font in browser
      await registerFont(customFont)

      // Add to custom fonts list
      setCustomFonts((prev) => [...prev, customFont])

      return true
    } catch (error) {
      console.error("Font upload failed:", error)
      alert(error instanceof Error ? error.message : "Failed to upload font")
      return false
    } finally {
      setLoadingFonts((prev) => {
        const newSet = new Set(prev)
        newSet.delete(fontId)
        return newSet
      })
    }
  }

  const deleteFont = (fontId: string) => {
    const font = customFonts.find((f) => f.id === fontId)
    if (font) {
      // Remove from document fonts
      const fontFaces = Array.from(document.fonts.values())
      fontFaces.forEach((fontFace) => {
        if (fontFace.family === font.family) {
          document.fonts.delete(fontFace)
        }
      })

      // Remove from state
      setCustomFonts((prev) => prev.filter((f) => f.id !== fontId))

      // Update localStorage
      const updatedFonts = customFonts.filter((f) => f.id !== fontId)
      if (updatedFonts.length === 0) {
        localStorage.removeItem("custom-fonts")
      } else {
        localStorage.setItem("custom-fonts", JSON.stringify(updatedFonts))
      }
    }
  }

  return {
    customFonts,
    loadingFonts,
    uploadFont,
    deleteFont,
  }
}
