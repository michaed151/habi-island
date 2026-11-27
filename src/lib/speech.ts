import * as Speech from 'expo-speech';

// 任務名稱朗讀：給還不識字的孩子
export function speak(text: string) {
  try {
    Speech.stop();
    Speech.speak(text, { language: 'zh-TW', rate: 0.9, pitch: 1.1 });
  } catch {
    // 沒有中文語音時靜默略過
  }
}
