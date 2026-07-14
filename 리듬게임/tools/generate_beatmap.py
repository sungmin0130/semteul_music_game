
import librosa
import numpy as np
import json
import os
import random

def generate_beatmap(audio_path, output_path, difficulty="Normal"):
    print(f"\n🎵 [{os.path.basename(audio_path)}] 분석을 시작합니다... (난이도: {difficulty})")
    
    y, sr = librosa.load(audio_path)
    tempo, beat_frames = librosa.beat.beat_track(y=y, sr=sr)
    beat_times = librosa.frames_to_time(beat_frames, sr=sr)
    
    print(f"✅ 추정 BPM: {tempo[0]:.2f}")
    print(f"✅ 추출된 총 비트 수: {len(beat_times)}개")
    
    density_map = {"Easy": 0.4, "Normal": 0.7, "Hard": 1.0}
    density = density_map.get(difficulty, 0.7)
    valid_beats = [t for t in beat_times if float(t) > 5.0]
    note_count = int(len(valid_beats) * density)
    selected_beats = random.sample(valid_beats, note_count)
    selected_beats.sort()
    lanes = ["LEFT", "UP", "DOWN", "RIGHT"]
    beatmap = []
    
    for time in selected_beats:
        beatmap.append({
            "time": round(float(time), 2),  
            "lane": random.choice(lanes)    
        })
        
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(beatmap, f, indent=4)
        
    print(f"🚀 채보 생성 완료: {output_path} (최종 노트 수: {len(beatmap)}개)")

if __name__ == "__main__":

    for i in range(1, 6):
        song_name = f"song{i}"
        audio_file = f"../music/{song_name}.mp3"
        json_file = f"../beatmaps/{song_name}_normal.json"
        
        try:
            generate_beatmap(audio_file, json_file, "Normal")
        except FileNotFoundError:
            print(f"❌ {song_name}.mp3 파일이 music 폴더에 없습니다. 건너뜁니다.")

# cd tools 
# python generate_beatmap.py