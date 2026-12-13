// Mathematical compatibility procedure documented at:
// https://github.com/whym3/jhora-ai/blob/9ed359ea1ac826a56a1adcf0e53845468c437304/src/core/tajaka/search.ts
// Independently expressed as a signed-angle bracket contraction. The returned
// instant is the LATER edge of a <=1-second bracket, rather than an exact root.
const DAY=86400000,JD_UNIX=2440587.5;
const signed=x=>((x+180)%360+360)%360-180;
export function returnBracket(longitude,target,seedJulianDay){
 const residual=jd=>signed(longitude((jd-JD_UNIX)*DAY)-target);
 let high=seedJulianDay,low=high-10,a,b,steps=0;
 for(;steps<80;steps++){
  a=residual(low);b=residual(high);
  if(a<=0&&b>=0&&b-a<120)break;
  high=low;low-=10;
 }
 if(steps===80)throw new Error('Annual solar crossing could not be bracketed.');
 let iterations=0;
 while((high-low)*86400>1){
  if(iterations++>=80||!Number.isFinite(a+b)||b<=a)throw new Error('Annual solar bracket did not converge.');
  const intercept=(low*b-high*a)/(b-a);
  let narrowed=false;
  for(const scale of [1024,16]){
   const left=intercept+(low-intercept)/scale,right=intercept+(high-intercept)/scale;
   const x=residual(left),y=residual(right);
   if(x<=0&&y>=0){low=left;high=right;a=x;b=y;narrowed=true;break;}
  }
  if(!narrowed){
   const centre=(low+high)/2,value=residual(centre);
   if(value>=0){high=centre;b=value;}else{low=centre;a=value;}
  }
 }
 return {instant:(high-JD_UNIX)*DAY,bracketStart:(low-JD_UNIX)*DAY,bracketEnd:(high-JD_UNIX)*DAY,bracketMilliseconds:(high-low)*DAY,iterations,steps};
}
