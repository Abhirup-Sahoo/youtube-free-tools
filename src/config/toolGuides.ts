export interface ToolGuideData {
  id: string
  heading: string
  steps: string[]
  faqs: { q: string; a: string }[]
}

export const TOOL_GUIDES: Record<string, ToolGuideData> = {
  'video-enhancer': {
    id: 'video-enhancer',
    heading: 'How to Enhance Video Quality Up to 4K',
    steps: [
      'Upload a local MP4, MOV, MKV, or WebM file via drag-and-drop or the file picker.',
      'Choose your target resolution (Original, 720p, 1080p, 1440p, or 4K UHD) with automatic aspect-ratio preservation.',
      'Select Standard FFmpeg Lanczos scaling or AI Real-ESRGAN enhancement (when a GPU worker is configured), then start enhancement and download the output.',
    ],
    faqs: [
      {
        q: 'Does upscaling stretch vertical or widescreen videos?',
        a: 'No. Output dimensions scale proportionally within the selected bounding box so 9:16 Shorts, 16:9 widescreen, and 1:1 videos keep their exact aspect ratio.',
      },
      {
        q: 'Why does cloud processing require backend configuration?',
        a: 'FFmpeg transcoding and Real-ESRGAN super-resolution exceed serverless function limits, so heavy rendering runs on a dedicated external worker with signed object storage.',
      },
    ],
  },
  'youtube-analyzer': {
    id: 'youtube-analyzer',
    heading: 'How to Analyze a YouTube Link',
    steps: [
      'Paste any standard YouTube watch, Shorts, live, or youtu.be URL into Card 1.',
      'Inspect extracted video ID, public metadata, available thumbnail resolutions, and responsive iframe embed code.',
      'Use Card 2 to inspect or convert authorized direct media URLs or local video files.',
    ],
    faqs: [
      {
        q: 'Which YouTube URL formats are supported?',
        a: 'Standard youtube.com/watch?v= links, youtu.be short links, youtube.com/shorts/, and embed URLs are all supported.',
      },
      {
        q: 'Does the analyzer require a YouTube login?',
        a: 'No. Public metadata and thumbnail URLs are inspected without requiring channel authentication.',
      },
    ],
  },
  'video-cropper': {
    id: 'video-cropper',
    heading: 'How to Crop Videos for YouTube & Shorts',
    steps: [
      'Select or drop a video file from your device.',
      'Pick a preset aspect ratio (16:9, 9:16 Shorts, 1:1, 4:5, or 4:3) or drag any of the 8 crop handles freely.',
      'Preview the framed area and export your cropped video directly in the browser.',
    ],
    faqs: [
      {
        q: 'Are my videos uploaded to a server during cropping?',
        a: 'No. Video cropping runs locally in your browser using HTML5 Canvas and MediaRecorder APIs.',
      },
      {
        q: 'What aspect ratio works best for YouTube Shorts?',
        a: 'Use the 9:16 Shorts preset to frame vertical full-screen clips cleanly.',
      },
    ],
  },
  'image-cropper': {
    id: 'image-cropper',
    heading: 'How to Crop Thumbnails & Channel Art',
    steps: [
      'Upload a PNG, JPG, or WebP image file.',
      'Choose a creator preset such as 16:9 Thumbnail, 1:1 Avatar, or 9:16 Story, and adjust zoom, rotation, or flip.',
      'Export the cropped image at full crispness for your YouTube upload.',
    ],
    faqs: [
      {
        q: 'What ratio should I use for YouTube video thumbnails?',
        a: 'YouTube recommends a 16:9 widescreen aspect ratio (for example 1280 × 720 or 1920 × 1080).',
      },
      {
        q: 'Does the image cropper add watermarks?',
        a: 'No. Every exported image is clean and watermark-free.',
      },
    ],
  },
  'video-converter': {
    id: 'video-converter',
    heading: 'How to Convert Local Video Files in Your Browser',
    steps: [
      'Load a local video file from your computer or phone.',
      'Choose your target output container (WebM, MP4, or WAV audio extraction).',
      'Start conversion and save the converted media directly to your device.',
    ],
    faqs: [
      {
        q: 'Is there any file upload to external servers?',
        a: 'No. Local conversion executes entirely on your device inside the browser.',
      },
      {
        q: 'Which browsers work best for MP4 or WebM conversion?',
        a: 'Modern Chromium-based browsers (Chrome, Edge), Firefox, and Safari provide the best WebCodecs/MediaRecorder support.',
      },
    ],
  },
  'video-to-audio': {
    id: 'video-to-audio',
    heading: 'How to Extract Audio from Video',
    steps: [
      'Drop or select a local video file in your browser.',
      'Choose MP3, lossless WAV, or M4A output quality settings.',
      'Process the track locally and download the extracted audio file.',
    ],
    faqs: [
      {
        q: 'Can I extract MP3 audio without uploading large videos?',
        a: 'Yes. Audio decoding and MP3/WAV encoding run 100% client-side in your browser.',
      },
      {
        q: 'Which format should I pick for editing vs sharing?',
        a: 'Use WAV for lossless editing in a DAW or video editor, and MP3 (192–320 kbps) for compact sharing.',
      },
    ],
  },
}
