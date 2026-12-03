"use strict";(self.webpackChunkrovs_tutorial=self.webpackChunkrovs_tutorial||[]).push([["2661"],{69412(e,t,a){a.d(t,{diagram:()=>b});var i=a(73590),l=a(25871),r=a(13226),s=a(58365),o=a(40797),n=a(78731),p=a(76936),c=a(74900),d=s.UI.pie,u={sections:new Map,showData:!1,config:d},g=u.sections,h=u.showData,f=structuredClone(d),m=(0,o.K2)(()=>structuredClone(f),"getConfig"),x=(0,o.K2)(()=>{g=new Map,h=u.showData,(0,s.IU)()},"clear"),w=(0,o.K2)(({label:e,value:t})=>{if(t<0)throw Error(`"${e}" has invalid value: ${t}. Negative values are not allowed in pie charts. All slice values must be >= 0.`);g.has(e)||(g.set(e,t),o.Rm.debug(`added new section: ${e}, with value: ${t}`))},"addSection"),S=(0,o.K2)(()=>g,"getSections"),$=(0,o.K2)(e=>{h=e},"setShowData"),v=(0,o.K2)(()=>h,"getShowData"),y={getConfig:m,clear:x,setDiagramTitle:s.ke,getDiagramTitle:s.ab,setAccTitle:s.SV,getAccTitle:s.iN,setAccDescription:s.EI,getAccDescription:s.m7,addSection:w,getSections:S,setShowData:$,getShowData:v},C=(0,o.K2)((e,t)=>{(0,l.S)(e,t),t.setShowData(e.showData),e.sections.map(t.addSection)},"populateDb"),T={parse:(0,o.K2)(async e=>{let t=await (0,n.qg)("pie",e);o.Rm.debug(t),C(t,y)},"parse")},D=(0,o.K2)(e=>`
  .pieCircle{
    stroke: ${e.pieStrokeColor};
    stroke-width : ${e.pieStrokeWidth};
    opacity : ${e.pieOpacity};
  }
  .pieOuterCircle{
    stroke: ${e.pieOuterStrokeColor};
    stroke-width: ${e.pieOuterStrokeWidth};
    fill: none;
  }
  .pieTitleText {
    text-anchor: middle;
    font-size: ${e.pieTitleTextSize};
    fill: ${e.pieTitleTextColor};
    font-family: ${e.fontFamily};
  }
  .slice {
    font-family: ${e.fontFamily};
    fill: ${e.pieSectionTextColor};
    font-size:${e.pieSectionTextSize};
    // fill: white;
  }
  .legend text {
    fill: ${e.pieLegendTextColor};
    font-family: ${e.fontFamily};
    font-size: ${e.pieLegendTextSize};
  }
`,"getStyles"),k=(0,o.K2)(e=>{let t=[...e.values()].reduce((e,t)=>e+t,0),a=[...e.entries()].map(([e,t])=>({label:e,value:t})).filter(e=>e.value/t*100>=1).sort((e,t)=>t.value-e.value);return(0,p.rL)().value(e=>e.value)(a)},"createPieArcs"),b={parser:T,db:y,renderer:{draw:(0,o.K2)((e,t,a,l)=>{o.Rm.debug("rendering pie chart\n"+e);let n=l.db,d=(0,s.D7)(),u=(0,r.$t)(n.getConfig(),d.pie),g=(0,i.D)(t),h=g.append("g");h.attr("transform","translate(225,225)");let{themeVariables:f}=d,[m]=(0,r.I5)(f.pieOuterStrokeWidth);m??=2;let x=u.textPosition,w=(0,p.JL)().innerRadius(0).outerRadius(185),S=(0,p.JL)().innerRadius(185*x).outerRadius(185*x);h.append("circle").attr("cx",0).attr("cy",0).attr("r",185+m/2).attr("class","pieOuterCircle");let $=n.getSections(),v=k($),y=[f.pie1,f.pie2,f.pie3,f.pie4,f.pie5,f.pie6,f.pie7,f.pie8,f.pie9,f.pie10,f.pie11,f.pie12],C=0;$.forEach(e=>{C+=e});let T=v.filter(e=>"0"!==(e.data.value/C*100).toFixed(0)),D=(0,c.UM)(y);h.selectAll("mySlices").data(T).enter().append("path").attr("d",w).attr("fill",e=>D(e.data.label)).attr("class","pieCircle"),h.selectAll("mySlices").data(T).enter().append("text").text(e=>(e.data.value/C*100).toFixed(0)+"%").attr("transform",e=>"translate("+S.centroid(e)+")").style("text-anchor","middle").attr("class","slice"),h.append("text").text(n.getDiagramTitle()).attr("x",0).attr("y",-200).attr("class","pieTitleText");let b=[...$.entries()].map(([e,t])=>({label:e,value:t})),K=h.selectAll(".legend").data(b).enter().append("g").attr("class","legend").attr("transform",(e,t)=>"translate(216,"+(22*t-22*b.length/2)+")");K.append("rect").attr("width",18).attr("height",18).style("fill",e=>D(e.label)).style("stroke",e=>D(e.label)),K.append("text").attr("x",22).attr("y",14).text(e=>n.getShowData()?`${e.label} [${e.value}]`:e.label);let A=512+Math.max(...K.selectAll("text").nodes().map(e=>e?.getBoundingClientRect().width??0));g.attr("viewBox",`0 0 ${A} 450`),(0,s.a$)(g,450,A,u.useMaxWidth)},"draw")},styles:D}}}]);