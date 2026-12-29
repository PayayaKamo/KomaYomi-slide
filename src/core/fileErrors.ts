import { mediaMessages } from './mediaMessages'

// English, Simplified Chinese, Japanese. Retain the original filename for context.
const messages = {
  ...mediaMessages,
  readerFormat: [
    'The KomaYomi reader project is incomplete or invalid.',
    '阅读器工程内容缺失或格式无效',
    'リーダーのプロジェクトが不完全か、無効です。',
  ],
  readerVersion: [
    'This KomaYomi reader file uses an unsupported version.',
    '阅读器工程版本不受支持',
    'このリーダーファイルのバージョンは未対応です。',
  ],
  readerReference: [
    'Open this reference project in KomaYomi, link its images, then export a packaged .mnproj.',
    '请在 KomaYomi 中打开引用型工程，关联图片后导出含原图的 .mnproj',
    'KomaYomi で参照形式のプロジェクトを開いて画像を再リンクし、画像を含む .mnproj に書き出してください。',
  ],
  readerLanguage: [
    'Choose an available language for the reader project.',
    '请选择可用的阅读器语言版本',
    'リーダーで使用できる言語を選択してください。',
  ],
  readerEmpty: [
    'No visible pages with images are available for this edition.',
    '此版本没有可见的漫画图片页',
    'この言語版には表示できる画像ページがありません。',
  ],
  readerAsset: [
    'An image is missing or does not match the reader inventory.',
    '阅读器工程原图缺失或与清单不符',
    '元画像がないか、リーダーの一覧と一致しません。',
  ],
  archive: [
    'Invalid or unsupported ZIP archive.',
    '压缩包已损坏或格式不受支持，请使用普通 ZIP 文件',
    'ZIP ファイルが壊れているか、形式が未対応です。',
  ],
  path: [
    'Unsafe path in the archive.',
    '压缩包包含不安全的文件路径',
    '安全でないファイルパスが含まれています。',
  ],
  archiveSize: [
    'The ZIP archive exceeds 512 MiB. Split it into smaller files.',
    '压缩包超过 512 MiB，请分卷导入',
    'ZIP ファイルを 512 MiB 以下に分割してください。',
  ],
  directory: [
    'Too many entries in the ZIP directory.',
    '压缩包目录过大，请拆分后导入',
    'ZIP の目次が大きすぎます。分割して読み込んでください。',
  ],
  encrypted: [
    'Please use an unencrypted ZIP archive.',
    '不支持加密压缩包，请先解密再导入',
    '暗号化されていない ZIP ファイルを使用してください。',
  ],
  entry: [
    'Each file in the ZIP archive must be 50 MiB or smaller.',
    '压缩包内单个文件不能超过 50 MiB',
    'ZIP 内の各ファイルは 50 MiB 以下にしてください。',
  ],
  inflated: [
    'The ZIP archive is too large when unpacked or its directory is damaged.',
    '压缩包展开后超过限制或目录有误',
    '展開後のサイズが上限を超えているか、ZIP の目次が壊れています。',
  ],
  duplicate: [
    'Duplicate file path in the ZIP archive.',
    '压缩包内有重名文件',
    'ZIP 内に同じパスのファイルが複数あります。',
  ],
  crc: [
    'ZIP checksum failed. Please obtain a fresh copy.',
    '压缩包校验失败，请检查文件是否完整',
    'ZIP の整合性チェックに失敗しました。もう一度入手してください。',
  ],
  size: [
    'Use images up to 64 megapixels and 32768 pixels on each side.',
    '图片尺寸无效，每边不得超过 32768 像素，单页最多 6400 万像素',
    '画像は各辺 32768 ピクセル以下、6400 万画素以内にしてください。',
  ],
  schema: [
    'A project field is missing or outside its allowed range.',
    '工程清单字段缺失或超出允许范围',
    'プロジェクトの必須項目がないか、値が範囲外です。',
  ],
  count: [
    'A project supports up to 500 pages, 5000 shots and 10000 captions.',
    '工程最多支持 500 页、5000 个镜头和 10000 个文字图层',
    '1 プロジェクトの上限は 500 ページ、5000 ショット、10000 テキストです。',
  ],
  version: [
    'Unsupported project version. Use a KomaYomi Slide v1 project.',
    '不支持这个工程版本，请使用 KomaYomi Slide v1 工程',
    'KomaYomi Slide v1 のプロジェクトを使用してください。',
  ],
  pageRef: [
    'A shot or caption refers to a missing page.',
    '工程中的镜头或文字引用了不存在的页面',
    'ショットまたはテキストの参照先ページがありません。',
  ],
  shotRef: [
    'A caption refers to a missing shot or to a shot on a different page.',
    '文字图层与镜头的页面不匹配',
    'テキストの参照先ショットがないか、別のページにあります。',
  ],
  pages: [
    'Split projects larger than 500 pages into smaller parts.',
    '单个工程最多 500 页，请拆分为多个工程',
    '500 ページを超える場合はプロジェクトを分割してください。',
  ],
  images: [
    'Images exceed 500 MiB in total. Split this project.',
    '工程图片总量不能超过 500 MiB，请分卷导入',
    '画像の合計が 500 MiB を超えています。プロジェクトを分割してください。',
  ],
  empty: ['Cannot import an empty image.', '无法导入空图片', '空の画像は読み込めません。'],
  imageSize: [
    'Each image must be 50 MiB or smaller.',
    '每张图片不能超过 50 MiB',
    '画像は 1 枚あたり 50 MiB 以下にしてください。',
  ],
  format: [
    'Unsupported image. Use JPG, PNG, WebP, GIF, BMP or AVIF.',
    '无法识别图片，请使用 JPG、PNG、WebP、GIF、BMP 或 AVIF',
    'JPG、PNG、WebP、GIF、BMP、AVIF の画像を使用してください。',
  ],
  decode: [
    'The image is damaged or unsupported by this browser.',
    '图片已损坏或当前浏览器不支持此格式',
    '画像が壊れているか、このブラウザーでは未対応です。',
  ],
  noImages: [
    'No supported images found in this archive.',
    '压缩包中没有可导入的漫画图片',
    'ZIP 内に読み込み可能な画像がありません。',
  ],
  external: [
    'External image links are unsupported.',
    '不支持外部图片链接',
    '外部画像へのリンクは使用できません。',
  ],
  readImage: [
    'Cannot read the source image. Check that the original is available.',
    '无法读取原图，请检查本地文件是否可用',
    '元の画像を読み込めません。ファイルを確認してください。',
  ],
  manifestSize: [
    'Project metadata exceeds 8 MiB. Split the project.',
    '工程清单超过 8 MiB',
    'プロジェクト情報が 8 MiB を超えています。分割してください。',
  ],
  manifest: [
    'Missing project.json. Open a .kys project file.',
    '未找到 project.json，请打开 .kys 工程文件',
    'project.json がありません。.kys ファイルを開いてください。',
  ],
  malformed: [
    'Cannot parse project.json.',
    '无法解析工程清单 project.json',
    'project.json を解析できません。',
  ],
  asset: [
    'Missing, invalid or repeated image path in the project.',
    '工程图片缺失、路径无效或重复引用',
    '画像パスが未指定、無効、または重複しています。',
  ],
  dimensions: [
    'The image size differs from the project metadata.',
    '工程图片尺寸与清单不符',
    '画像のサイズがプロジェクト情報と一致しません。',
  ],
  missingDraft: [
    'Draft images are missing. Restore a project file.',
    '本地草稿的图片不完整，请从工程文件恢复',
    '下書きの画像が見つかりません。プロジェクトファイルから復元してください。',
  ],
  draftConflict: [
    'Another tab updated the local draft. Export this tab’s changes as a .kys file, then refresh to load the latest draft.',
    '其他标签页已更新本地草稿。请先把本页的修改导出为 .kys 文件，再刷新页面载入最新草稿。',
    '別のタブで下書きが更新されました。このタブの変更を .kys に書き出してから、再読み込みして最新の下書きを開いてください。',
  ],
  storage: [
    'Local drafts are unavailable. Export a project backup.',
    '此浏览器无法使用本地草稿，请导出工程备份',
    '下書きを保存できません。プロジェクトを書き出してください。',
  ],
  privacy: [
    'Cannot access local drafts. Check your browser privacy settings.',
    '无法访问本地草稿，请检查浏览器隐私设置',
    '下書きにアクセスできません。ブラウザーのプライバシー設定を確認してください。',
  ],
  quota: [
    'Insufficient browser storage. Export a project backup now.',
    '浏览器可用空间不足，请立即导出工程备份',
    'ブラウザーの空き容量が不足しています。今すぐプロジェクトを書き出してください。',
  ],
  io: [
    'Draft storage failed. Export a project backup.',
    '本地草稿读写失败，请导出工程备份',
    '下書きの読み書きに失敗しました。プロジェクトを書き出してください。',
  ],
} as const

export type FileErrorCode = keyof typeof messages
type Language = 'en' | 'zh' | 'ja'

export class SlideFileError extends Error {
  readonly code: FileErrorCode
  readonly suffix: string

  constructor(code: FileErrorCode, detail = '') {
    const suffix = detail ? ' — ' + detail.slice(0, 160) : ''
    super(messages[code][0] + suffix)
    this.code = code
    this.suffix = suffix
  }
}

export function formatFileError(error: unknown, lang: Language = 'en'): string {
  if (error instanceof SlideFileError) {
    return messages[error.code][{ en: 0, zh: 1, ja: 2 }[lang]] + error.suffix
  }
  return error instanceof Error ? error.message : String(error)
}
