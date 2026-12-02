import * as T from "three";
import { Parts, torus, turned, type Palette } from "./finish";
export function buildCrystal(m:Palette) {
  const parts=new Parts(),group=new T.Group();
  // A cut-glass water decanter and a low coupe are functional table objects.
  const decanter=turned([[.003,.004],[.19,.004],[.207,.022],[.216,.060],[.217,.15],[.239,.32],[.237,.39],[.222,.45],[.181,.505],[.118,.55],[.087,.586],[.079,.65],[.078,.738],[.090,.766],[.099,.778],[.097,.79],[.082,.791],[.071,.764],[.066,.67],[.072,.594],[.087,.555],[.15,.513],[.207,.447],[.219,.378],[.213,.2],[.198,.091],[.178,.064],[.006,.064]],64);
  const p=decanter.attributes.position;
  for(let i=0;i<p.count;i++){
    const y=p.getY(i),a=Math.atan2(p.getZ(i),p.getX(i));
    const amp=.044*Math.sin(Math.PI*Math.min(1,Math.max(0,(y-.05)/.50)))**2;
    const k=1+amp*Math.cos(14*a+.3*y);
    p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k);
  }
  decanter.computeVertexNormals();
  parts.add(decanter,m.crystal,[-.22,.067,-.13]);
  parts.add(turned([[.001,0],[.062,0],[.069,.056],[.086,.066],[.102,.092],[.105,.135],[.084,.176],[.050,.193],[.001,.193]],16),m.crystal,[-.22,.835,-.13]);
  parts.add(turned([[.001,.066],[.17,.066],[.191,.092],[.206,.216],[.211,.29],[.205,.293],[.001,.293]],40),m.amber,[-.22,.067,-.13]);
  const coupe=turned([[.001,0],[.115,0],[.126,.013],[.10,.023],[.033,.039],[.018,.071],[.017,.154],[.030,.18],[.078,.19],[.143,.211],[.183,.238],[.199,.270],[.202,.298],[.196,.302],[.19,.28],[.174,.25],[.099,.208],[.020,.188]],40);
  parts.add(coupe,m.crystal,[.24,.068,.135]);
  parts.add(torus(.20,.003,48),m.gold,[.24,.369,.135]);
  // Low pewter tray with a rolled edge; it rests on the runner.
  parts.add(turned([[.001,0],[.90,0],[.99,.008],[1,.018],[.988,.027],[.954,.028],[.936,.018],[.001,.018]],72),m.silver,[0,.036,0],[0,-.27,0],[.60,1,.405]);
  for(const mesh of parts.meshes()){mesh.castShadow=mesh.material!==m.crystal;group.add(mesh);}
  group.name="Cut-crystal water decanter and a coupe on a silver tray";return group;
}
