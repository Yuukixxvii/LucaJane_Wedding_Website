import { useEffect, useRef } from "react";

export default function MusicPlayer() {
  const audioRef = useRef(null);
  const hasStartedRef = useRef(false);

  useEffect(() => {
    // PREVENT DOUBLE INIT
    if (hasStartedRef.current) return;

    hasStartedRef.current = true;

    const audio = new Audio("/Perfect.mp3");

    audio.loop = true;
    audio.volume = 0;

    audioRef.current = audio;

    const fadeIn = () => {
      let volume = 0;

      const interval = setInterval(() => {
        if (volume < 0.4) {
          volume += 0.02;
          audio.volume = volume;
        } else {
          clearInterval(interval);
        }
      }, 200);
    };

    const startMusic = async () => {
      try {
        await audio.play();

        fadeIn();
      } catch (err) {
        console.log("Autoplay blocked");

        const handleFirstInteraction = async () => {
          try {
            await audio.play();

            fadeIn();
          } catch (e) {
            console.log(e);
          }

          window.removeEventListener("click", handleFirstInteraction);
        };

        window.addEventListener("click", handleFirstInteraction, {
          once: true,
        });
      }
    };

    startMusic();

    return () => {
      audio.pause();
      audio.currentTime = 0;
    };
  }, []);

  return null;
}
