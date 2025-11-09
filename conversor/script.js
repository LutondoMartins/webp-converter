const uploadZone = document.getElementById("uploadZone")
const fileInput = document.getElementById("fileInput")
const controls = document.getElementById("controls")
const imagesGrid = document.getElementById("imagesGrid")
const stats = document.getElementById("stats")
const actions = document.getElementById("actions")

const qualitySlider = document.getElementById("quality")
const qualityValue = document.getElementById("qualityValue")

const statOriginalSize = document.getElementById("statOriginalSize")
const statWebpSize = document.getElementById("statWebpSize")
const statSavings = document.getElementById("statSavings")

const downloadAllBtn = document.getElementById("downloadAllBtn")
const resetBtn = document.getElementById("resetBtn")

let images = []

// Upload zone click
uploadZone.addEventListener("click", () => {
  fileInput.click()
})

// Drag and drop
uploadZone.addEventListener("dragover", (e) => {
  e.preventDefault()
  uploadZone.classList.add("drag-over")
})

uploadZone.addEventListener("dragleave", () => {
  uploadZone.classList.remove("drag-over")
})

uploadZone.addEventListener("drop", (e) => {
  e.preventDefault()
  uploadZone.classList.remove("drag-over")

  const files = Array.from(e.dataTransfer.files)
  handleFiles(files)
})

// File input change
fileInput.addEventListener("change", (e) => {
  const files = Array.from(e.target.files)
  handleFiles(files)
})

// Quality slider
qualitySlider.addEventListener("input", (e) => {
  qualityValue.textContent = e.target.value
  if (images.length > 0) {
    images.forEach((img) => {
      convertToWebP(img, e.target.value / 100)
    })
  }
})

downloadAllBtn.addEventListener("click", async () => {
  if (images.length === 1) {
    // Single image - direct download
    window.downloadImage(images[0])
  } else if (images.length > 1) {
    // Multiple images - create ZIP
    await downloadAllAsZip()
  }
})

// Reset button
resetBtn.addEventListener("click", () => {
  images = []
  fileInput.value = ""
  imagesGrid.innerHTML = ""

  controls.classList.add("hidden")
  imagesGrid.classList.add("hidden")
  stats.classList.add("hidden")
  actions.classList.add("hidden")

  qualitySlider.value = 90
  qualityValue.textContent = "90"
})

function handleFiles(files) {
  const imageFiles = files.filter((file) => file.type.startsWith("image/"))

  if (imageFiles.length === 0) {
    alert("Por favor, selecione arquivos de imagem válidos.")
    return
  }

  // Show controls
  controls.classList.remove("hidden")
  imagesGrid.classList.remove("hidden")
  stats.classList.remove("hidden")
  actions.classList.remove("hidden")

  // Process each image
  imageFiles.forEach((file) => {
    const imageData = {
      id: Date.now() + Math.random(),
      originalFile: file,
      originalName: file.name,
      originalSize: file.size,
      webpBlob: null,
      webpSize: 0,
    }

    images.push(imageData)
    createImageCard(imageData)
    convertToWebP(imageData, qualitySlider.value / 100)
  })

  updateStats()
}

function createImageCard(imageData) {
  const card = document.createElement("div")
  card.className = "image-card"
  card.id = `card-${imageData.id}`

  card.innerHTML = `
    <div class="image-card-header">
      <span class="image-name">${imageData.originalName}</span>
      <button class="btn-remove" onclick="removeImage('${imageData.id}')">✕</button>
    </div>
    <div class="image-previews">
      <div class="preview-column">
        <div class="preview-label">Original</div>
        <img class="preview-img" id="original-${imageData.id}" alt="Original">
        <div class="preview-size" id="original-size-${imageData.id}">${formatFileSize(imageData.originalSize)}</div>
      </div>
      <div class="preview-column">
        <div class="preview-label">WebP</div>
        <img class="preview-img" id="webp-${imageData.id}" alt="WebP">
        <div class="preview-size" id="webp-size-${imageData.id}">Convertendo...</div>
      </div>
    </div>
    <div class="image-card-footer">
      <div class="savings" id="savings-${imageData.id}">-</div>
      <button class="btn btn-small" onclick="window.downloadImage('${imageData.id}')">⬇️ Baixar</button>
    </div>
  `

  imagesGrid.appendChild(card)

  // Load original preview
  const reader = new FileReader()
  reader.onload = (e) => {
    document.getElementById(`original-${imageData.id}`).src = e.target.result
  }
  reader.readAsDataURL(imageData.originalFile)
}

function convertToWebP(imageData, quality) {
  const reader = new FileReader()

  reader.onload = (e) => {
    const img = new Image()
    img.crossOrigin = "anonymous"

    img.onload = () => {
      const canvas = document.createElement("canvas")
      canvas.width = img.width
      canvas.height = img.height

      const ctx = canvas.getContext("2d")
      ctx.drawImage(img, 0, 0)

      canvas.toBlob(
        (blob) => {
          imageData.webpBlob = blob
          imageData.webpSize = blob.size

          // Display WebP preview
          const webpUrl = URL.createObjectURL(blob)
          const webpImg = document.getElementById(`webp-${imageData.id}`)
          if (webpImg) {
            webpImg.src = webpUrl
          }

          // Update size
          const webpSizeEl = document.getElementById(`webp-size-${imageData.id}`)
          if (webpSizeEl) {
            webpSizeEl.textContent = formatFileSize(blob.size)
          }

          // Calculate savings
          const savings = ((1 - blob.size / imageData.originalSize) * 100).toFixed(1)
          const savingsEl = document.getElementById(`savings-${imageData.id}`)
          if (savingsEl) {
            savingsEl.textContent = `Economia: ${savings}%`
            savingsEl.style.color = savings > 0 ? "var(--accent)" : "var(--muted-foreground)"
          }

          updateStats()
        },
        "image/webp",
        quality,
      )
    }

    img.src = e.target.result
  }

  reader.readAsDataURL(imageData.originalFile)
}

window.removeImage = (id) => {
  const index = images.findIndex((img) => img.id == id)
  if (index > -1) {
    images.splice(index, 1)
    const card = document.getElementById(`card-${id}`)
    if (card) {
      card.remove()
    }
    updateStats()

    if (images.length === 0) {
      resetBtn.click()
    }
  }
}

window.downloadImage = (id) => {
  const imageData = typeof id === "string" ? images.find((img) => img.id == id) : id

  if (imageData && imageData.webpBlob) {
    const url = URL.createObjectURL(imageData.webpBlob)
    const a = document.createElement("a")
    a.href = url
    a.download = imageData.originalName.replace(/\.[^/.]+$/, "") + ".webp"
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }
}

async function downloadAllAsZip() {
  // Simple ZIP implementation using browser APIs
  const zip = await createZip()

  for (const imageData of images) {
    if (imageData.webpBlob) {
      const fileName = imageData.originalName.replace(/\.[^/.]+$/, "") + ".webp"
      await zip.addFile(fileName, imageData.webpBlob)
    }
  }

  const zipBlob = await zip.generate()
  const url = URL.createObjectURL(zipBlob)
  const a = document.createElement("a")
  a.href = url
  a.download = "imagens-convertidas.zip"
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

async function createZip() {
  const files = []

  return {
    addFile: async (name, blob) => {
      const arrayBuffer = await blob.arrayBuffer()
      files.push({ name, data: new Uint8Array(arrayBuffer) })
    },
    generate: async () => {
      // Create a simple ZIP file structure
      const encoder = new TextEncoder()
      const chunks = []

      for (const file of files) {
        // Local file header
        const fileName = encoder.encode(file.name)
        const header = new Uint8Array(30 + fileName.length)

        // Signature
        header[0] = 0x50
        header[1] = 0x4b
        header[2] = 0x03
        header[3] = 0x04

        // Version
        header[4] = 0x14
        header[5] = 0x00

        // Flags
        header[6] = 0x00
        header[7] = 0x00

        // Compression method (0 = no compression)
        header[8] = 0x00
        header[9] = 0x00

        // File name length
        header[26] = fileName.length & 0xff
        header[27] = (fileName.length >> 8) & 0xff

        // File name
        header.set(fileName, 30)

        chunks.push(header)
        chunks.push(file.data)
      }

      // Central directory end
      const endRecord = new Uint8Array(22)
      endRecord[0] = 0x50
      endRecord[1] = 0x4b
      endRecord[2] = 0x05
      endRecord[3] = 0x06

      chunks.push(endRecord)

      return new Blob(chunks, { type: "application/zip" })
    },
  }
}

function updateStats() {
  const totalOriginal = images.reduce((sum, img) => sum + img.originalSize, 0)
  const totalWebp = images.reduce((sum, img) => sum + img.webpSize, 0)
  const totalSavings = totalOriginal > 0 ? ((1 - totalWebp / totalOriginal) * 100).toFixed(1) : 0

  statOriginalSize.textContent = formatFileSize(totalOriginal)
  statWebpSize.textContent = formatFileSize(totalWebp)
  statSavings.textContent = totalSavings + "%"
  statSavings.style.color = totalSavings > 0 ? "var(--accent)" : "var(--muted-foreground)"
}

// Format file size
function formatFileSize(bytes) {
  if (bytes === 0) return "0 Bytes"

  const k = 1024
  const sizes = ["Bytes", "KB", "MB", "GB"]
  const i = Math.floor(Math.log(bytes) / Math.log(k))

  return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
}
