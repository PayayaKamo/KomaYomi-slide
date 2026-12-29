export const mediaMessages = {
  canvas: [
    'The canvas could not be created. Try a lower resolution.',
    '无法创建画布，请降低分辨率后重试。',
    'キャンバスを作成できません。解像度を下げてください。',
  ],
  encoding: [
    'Video encoding failed. Try a lower resolution or a desktop browser.',
    '视频编码失败，请降低分辨率或换用桌面浏览器。',
    '動画のエンコードに失敗しました。解像度を下げるか、パソコンのブラウザーをお試しください。',
  ],
  encoder: [
    'This browser cannot export video. Try desktop Chrome, Edge or Safari.',
    '此浏览器不支持视频导出，请用桌面版 Chrome、Edge 或 Safari 打开工程。',
    '動画を書き出せません。パソコンの Chrome、Edge、Safari をお試しください。',
  ],
  hidden: [
    'Real-time recording stopped. Keep this tab visible while exporting.',
    '实时录制已中止，导出时请保持页面在前台。',
    '録画を中止しました。書き出し中はこのタブを表示したままにしてください。',
  ],
  timeline: [
    'Add a shot and set a playback time greater than zero.',
    '请先添加镜头，并设置大于零的播放时长。',
    'ショットを追加し、再生時間を 0 秒より長く設定してください。',
  ],
  resolution: ['Invalid video resolution.', '无效的视频尺寸。', '動画の解像度が正しくありません。'],
} as const
