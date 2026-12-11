using System;
using System.Text;
using System.Runtime.InteropServices;
using System.Globalization;
class SwissOracle {
 [DllImport("kernel32.dll", CharSet=CharSet.Unicode)] static extern bool SetDllDirectory(string path);
 [DllImport("swedll32.dll", EntryPoint="_swe_set_ephe_path@4", ExactSpelling=true)] static extern void SetPath(string path);
 [DllImport("swedll32.dll", EntryPoint="_swe_version@4", ExactSpelling=true)] static extern IntPtr Version(StringBuilder s);
 [DllImport("swedll32.dll", EntryPoint="_swe_calc_ut@24", ExactSpelling=true)] static extern int Calc(double jd,int body,int flags,[Out] double[] xx,StringBuilder err);
 [DllImport("swedll32.dll", EntryPoint="_swe_fixstar_ut@24", ExactSpelling=true)] static extern int Star(StringBuilder star,double jd,int flags,[Out] double[] xx,StringBuilder err);
 [DllImport("swedll32.dll", EntryPoint="_swe_set_sid_mode@20", ExactSpelling=true)] static extern void Sid(int mode,double t0,double a0);
 [DllImport("swedll32.dll", EntryPoint="_swe_get_ayanamsa_ex_ut@20", ExactSpelling=true)] static extern int Aya(double jd,int flags,out double aya,StringBuilder err);
 [DllImport("swedll32.dll", EntryPoint="_swe_deltat@8", ExactSpelling=true)] static extern double DeltaT(double jd);
 [DllImport("swedll32.dll", EntryPoint="_swe_houses_ex@40", ExactSpelling=true)] static extern int Houses(double jd,int flags,double lat,double lon,int sys,[Out] double[] cusps,[Out] double[] axes);
 static string N(double d){return d.ToString("R",CultureInfo.InvariantCulture);}
 static void Main(string[] args){
  CultureInfo.CurrentCulture=CultureInfo.InvariantCulture;
  SetDllDirectory(@"C:\Program Files (x86)\Jagannatha Hora\bin");
  SetPath(@"C:\Program Files (x86)\Jagannatha Hora\jhcore\ephe");
  double jd=double.Parse(args[0]);int flags=args.Length>1?int.Parse(args[1]):258;Sid(args.Length>4?int.Parse(args[4]):27,0,0);
  var err=new StringBuilder(1024);var version=new StringBuilder(256);Version(version);
  Console.WriteLine("version,"+version+",deltaTSeconds,"+N(DeltaT(jd)*86400));
  var eps=new double[6];Calc(jd,-1,flags,eps,err);Console.WriteLine("Ecliptic,"+String.Join(",",Array.ConvertAll(eps,x=>N(x))));
  int[] bodies={0,1,4,2,5,3,6,11,10};string[] names={"Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn","TrueNode","MeanNode"};
  for(int i=0;i<bodies.Length;i++){var xx=new double[6];err.Clear();int ret=Calc(jd,bodies[i],flags,xx,err);Console.WriteLine(names[i]+","+N(xx[0])+","+N(xx[1])+","+N(xx[2])+","+N(xx[3])+","+ret+","+err);}
  foreach(int mode in new int[]{1,5,27}){Sid(mode,0,0);double aya;err.Clear();int ret=Aya(jd,flags,out aya,err);Console.WriteLine("Aya"+mode+","+N(aya)+","+ret+","+err);}
  var star=new StringBuilder("Spica",256);var sx=new double[6];err.Clear();int sr=Star(star,jd,flags,sx,err);Console.WriteLine("Spica,"+N(sx[0])+","+N(sx[1])+","+N(sx[2])+","+sr+","+err);
  if(args.Length>3){var cusp=new double[13];var axes=new double[10];Houses(jd,0,double.Parse(args[2]),double.Parse(args[3]),'P',cusp,axes);Console.WriteLine("Ascendant,"+N(axes[0]));Console.WriteLine("MC,"+N(axes[1]));Console.WriteLine("ARMC,"+N(axes[2]));}
 }
}
