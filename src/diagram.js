import { axesOf } from './fastening.js';
import { section, toMM } from './reference.js';
import { contours,endRules } from './ends.js';
import { stop } from './auxiliary.js';

// Only numeric attributes and formatted measurements are rendered here.
export function drawLayout(svg,spec,format,mount,clamp,auxiliaries=[]) {
  svg.replaceChildren();
  if (!spec) return;
  const { length, total, left, right, centers, base } = spec;
  const scale = 630/total, start = 25+left.length*scale, finish = start+length*scale;
  const w = toMM(section.groove)*scale;
  const slots = centers.map(center => {
    const x = start + (length/2+center)*scale;
    return 'H'+(x-w/2)+'V46h'+w+'V25';
  }).join('');
  function end(a,b,ext,sign) {
    const {rise} = ext;
    if (b<=a) return '';
    const y = rise ? 13 : 25;
    if (ext.smooth) {
      const x = sign<0?b:a, tip = sign<0?a:b, land = x+sign*endRules.land*scale;
      const z = rise?25:25+contours(ext).fall*7;
      return '<path fill="#ad6651" d="M'+x+' '+y+'H'+land+'L'+tip+' '+z+(rise?'V64':'V'+(64-4*contours(ext).lift)+'Q'+tip+' 64 '+land+' 64')+'H'+x+'Z"/>';
    }
    return '<path fill="#ad6651" d="M'+a+' '+y+'H'+b+'V64H'+a+'Z"/>';
  }
  const axis = mount && start+(length/2+mount.x)*scale;
  const bolts = mount && axesOf(clamp).map(x=>axis+x*scale);
  const span = clamp && clamp.length*scale;
  const marker = mount ? '<g fill="#446c81"><rect x="'+(axis-span/2)+'" y="6" width="'+span+
    '" height="7" rx="2"/>'+(clamp.zones?.pads??[]).map(p=>'<rect x="'+(axis+p.lo*scale)+
    '" y="12" width="'+clamp.zones.span*scale+'" height="5"/>').join('')+
    bolts.map(bolt=>'<path d="M'+(bolt-5)+' 13h10l-5 10Z"/>').join('')+'</g>' : '';
  const stops = auxiliaries.map(({x,code})=>'<rect x="'+(start+(length/2+x-stop.length/2)*scale)+
    '" y="15" width="'+(stop.length*scale)+'" height="7" rx="2" fill="'+(code?'#973e30':'#db834e')+'"/>').join('');
  svg.innerHTML = marker+stops+end(25,start,left,-1)+end(finish,655,right,1)+
    '<path fill="#78885a" d="M'+start+' 25'+slots+'H'+finish+'V64H'+start+'Z"/>'+
    '<rect x="'+start+'" y="64" width="'+(length*scale)+'" height="'+Math.min(10,base.thickness+4)+'" fill="#404b36"/>'+
    '<path d="M25 79v10m0-5H655m0-5v10" stroke="#74806d"/>'+
    '<rect x="260" y="74" width="160" height="22" fill="#fafbf9"/>'+
    '<text x="340" y="91">'+format(total)+' mm</text>';
}
