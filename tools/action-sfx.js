'use strict';
/* 액션판의 비어 있던 효과음을 jsfxr로 만든다(https://github.com/chr15m/jsfxr, 퍼블릭 도메인). 같은 값이면 늘 같은 파일이 나온다.
   준비: 저장소 밖에서 npm i jsfxr@1.4.1. 실행: node tools/action-sfx.js <jsfxr 폴더(…/node_modules/jsfxr)>
   소리를 바꾸려면 https://sfxr.me 에서 들어 보며 고친 뒤 값을 아래 표에 옮긴다. */
const fs = require('fs'), path = require('path'), { Params, SoundEffect } = require(path.resolve(process.argv[2] || 'node_modules/jsfxr'));
const SQUARE = 0, SINE = 2, NOISE = 3, OUT = path.join(__dirname, '../action/audio'), PEAK = 0.7;
const SFX = {
  jump: { wave_type: SINE, p_base_freq: 0.24, p_freq_ramp: 0.2, p_env_sustain: 0.1, p_env_decay: 0.24, p_lpf_freq: 0.6 },
  land: { wave_type: NOISE, p_base_freq: 0.16, p_freq_ramp: -0.2, p_env_sustain: 0.06, p_env_punch: 0.3, p_env_decay: 0.22, p_lpf_freq: 0.32 },
  dash: { wave_type: NOISE, p_base_freq: 0.42, p_freq_ramp: 0.12, p_env_attack: 0.12, p_env_sustain: 0.12, p_env_decay: 0.28, p_lpf_freq: 0.5, p_hpf_freq: 0.12 },
  step: { wave_type: NOISE, p_base_freq: 0.2, p_env_sustain: 0.02, p_env_decay: 0.13, p_lpf_freq: 0.3 },
  ui: { wave_type: SQUARE, p_duty: 0.4, p_base_freq: 0.36, p_env_sustain: 0.08, p_env_decay: 0.16, p_lpf_freq: 0.45 },
  pick: { wave_type: SQUARE, p_duty: 0.3, p_base_freq: 0.34, p_env_sustain: 0.2, p_env_decay: 0.42, p_arp_speed: 0.6, p_arp_mod: 0.36, p_lpf_freq: 0.55 },
  door: { wave_type: NOISE, p_base_freq: 0.1, p_env_attack: 0.15, p_env_sustain: 0.32, p_env_decay: 0.45, p_lpf_freq: 0.26, p_vib_strength: 0.2, p_vib_speed: 0.3 },
  empty: { wave_type: SQUARE, p_duty: 0.2, p_base_freq: 0.17, p_freq_ramp: -0.08, p_env_sustain: 0.09, p_env_decay: 0.18, p_lpf_freq: 0.4 },
};
fs.mkdirSync(OUT, { recursive: true });
const real = Math.random;
for (const [name, v] of Object.entries(SFX)) {
  let s = 1; Math.random = () => (s = (s * 48271) % 2147483647) / 2147483647; // 잡음도 늘 같게
  const p = Object.assign(new Params(), v, { sound_vol: 0.5, sample_rate: 44100, sample_size: 16 }), raw = new SoundEffect(p).getRawBuffer().normalized; Math.random = real;
  let top = 0; for (const a of raw) top = Math.max(top, Math.abs(a)); const n = raw.length >> 1, b = Buffer.alloc(44 + n * 2), k = PEAK / (top || 1);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(22050, 24); b.writeUInt32LE(44100, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round((raw[i * 2] + raw[i * 2 + 1]) / 2 * k * 32767), 44 + i * 2);
  fs.writeFileSync(path.join(OUT, name + '.wav'), b); console.log(name, Math.round(n / 22.05) + 'ms', 'peak', top.toFixed(2), b.length + 'B');
}
