import { ShaderMaterial } from 'three';

export function chrome() {
  // Continuous studio reflections, sampled in view space.
  return new ShaderMaterial({
    vertexShader: `
      varying vec3 n, pos;
      void main(){
        n = normalMatrix * normal;
        vec4 p = modelViewMatrix * vec4(position,1.);
        pos = p.xyz;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      varying vec3 n, pos;
      float strip(float x,float width,float blur){
        return 1.-smoothstep(width,width+blur,abs(x));
      }
      void main(){
        vec3 N = normalize(n);
        vec3 V = normalize(-pos);
        vec3 r = reflect(-V,N);
        float y = r.y + .26*r.x + .21*sin(4.*r.z+2.*r.x);
        vec3 silver = vec3(.035,.05,.1);
        silver += vec3(.63,.68,.78)*smoothstep(.0,.67,y);
        silver += vec3(.97,.98,1.)*strip(y-.34,.075,.22);
        silver += vec3(.64,.7,.85)*strip(y+.49,.025,.18);
        silver += vec3(.07,.17,.98)*strip(y+.85,.15,.25);
        silver += vec3(.92,.97,1.)*strip(r.x+.7*r.z-.25,.04,.14);
        silver += vec3(.36,.44,.67)*strip(r.x+.47*r.z+.54,.11,.38);
        silver += vec3(.32,.43,1.)*pow(1.-abs(dot(N,V)),2.);
        gl_FragColor = vec4(silver*.76,1.);
      }`
  });
}
