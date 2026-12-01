import { useState } from "react";
import ttsService from "../services/ttsService";
import styles from "./VoiceStory.module.css";

export default function VoiceStory({ story }) {
  const [playing, setPlaying] = useState(false);
  const handlePlay = async () => {
    setPlaying(true);
    try {
      const blob = await ttsService.generateAudio(story);
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audio.play();
      audio.onended = () => {
        setPlaying(false);
        URL.revokeObjectURL(url);
      };
    } catch (e) {
      console.error("TTS error", e);
      setPlaying(false);
    }
  };

  return (
    <div className={styles.container}>
      <p className={styles.storyText}>{story}</p>
      <button className={styles.btnPrimary} onClick={handlePlay} disabled={playing} aria-label="Play AI threat narration">
        {playing ? "🔊 Speaking…" : "🔊 Play Story"}
      </button>
    </div>
  );
}
