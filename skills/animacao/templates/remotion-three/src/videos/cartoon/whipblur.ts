// Borrão direcional de whip (câmera que esconde o corte). Passe de CONVOLUÇÃO, vai depois do lens e antes do bloom:
// ink → lens pre → lens main → WHIP → bloom → tone → grade. `len` em px a 1080x1920 (escala por altura/1920), `ang` em rad
// (0 = horizontal). 24 taps fixos, kernel caixa simétrico (obturador largo: 360-720° nos shorts de referência; estimativa
// visual, ver skills/animacao/SKILL.md#câmera-3d-transições-e-detalhamento-reverso-de-duas-referências). Sem ruído por pixel: nenhum tremor entre frames. len < 0,5 = desligado.
// Bônus `zoom` (0..1): componente radial (whip com zoom, atravessar a moldura), borrão cresce com a distância ao centro.
import { Effect, EffectAttribute, BlendFunction } from "postprocessing";
import { Uniform } from "three";

const frag = /* glsl */ `
uniform float len;   // px a 1080x1920
uniform float ang;   // rad
uniform float zoom;  // 0..1: mistura radial
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  if (len < 0.5) { outputColor = inputColor; return; }
  float s = resolution.y / 1920.0;
  vec2 dir = vec2(cos(ang), sin(ang));
  vec2 rad = uv - 0.5;
  vec2 d = mix(dir * len * s / resolution, rad * (len * s / resolution.y) * 2.0, zoom);
  vec3 acc = vec3(0.0); float ws = 0.0;
  for (int i = 0; i < 24; i++) {
    float t = (float(i) + 0.5) / 24.0 - 0.5;
    acc += texture2D(inputBuffer, clamp(uv + d * t, 0.0, 1.0)).rgb; ws += 1.0;
  }
  outputColor = vec4(acc / ws, inputColor.a);
}`;

export class WhipBlurEffect extends Effect {
  constructor() {
    super("WhipBlurEffect", frag, {
      blendFunction: BlendFunction.NORMAL,
      attributes: EffectAttribute.CONVOLUTION,
      uniforms: new Map<string, Uniform>([["len", new Uniform(0)], ["ang", new Uniform(0)], ["zoom", new Uniform(0)]]),
    });
  }
  set len(v: number) { this.uniforms.get("len")!.value = v; }
  set ang(v: number) { this.uniforms.get("ang")!.value = v; }
  set zoom(v: number) { this.uniforms.get("zoom")!.value = v; }
}
