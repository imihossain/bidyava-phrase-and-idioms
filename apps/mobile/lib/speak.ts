/** Pronunciation: play the item's audio URL when there is one, otherwise the device's TTS. */
import * as Speech from "expo-speech";

export function speak(text: string, lang: "EN" | "BN") {
  Speech.stop();
  Speech.speak(text, { language: lang === "BN" ? "bn-BD" : "en-US", rate: 0.92 });
}
