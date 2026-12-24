// Crane girder engine (units: t, m for loads; cm for sections)
#define EX extern "C" __attribute__((visibility("default")))
static double in[48], out[40], M[101], V[101], lm[101], lv[101];
EX double* inp(){return in;} EX double* res(){return out;}
EX double* envM(){return M;} EX double* envV(){return V;}
EX double* liveM(){return lm;} EX double* liveV(){return lv;}
static double mx(double a,double b){return a>b?a:b;}
static double mn(double a,double b){return a<b?a:b;}
static double ab(double a){return a<0?-a:a;}
static double rt(double a){return __builtin_sqrt(a);}
// in: 0 L,1 P,2 n,3 impact,4 surge,5 Fy,6 ow(kg/m, 0=section),7 weight,8 h,9 b,10 tw,11 tf,12 h-2c(mm)
// 13 Ix,14 Sx,15 Iy,16 Sy, 17 add type(0,1 plate,2 channel), 18 A add, 19 y add(from girder bottom),
// 20 added height, 37 added own Ix, 21 Iy add, 22 width add(cm), 23 A girder, 24.. wheel offsets
static double L,P; static int n;
static double react(double s){double R=0;for(int i=0;i<n;i++){double x=s+in[24+i];if(x>=-1e-9&&x<=L+1e-9)R+=P*(L-x)/L;}return R;}
static void at(double s,double x,double&m,double&v){
  double Ra=react(s),left=0,mo=0;
  for(int i=0;i<n;i++){double a=s+in[24+i];if(a>=-1e-9&&a<x-1e-9){left+=P;mo+=P*(x-a);}}
  m=Ra*x-mo; v=Ra-left;}
EX void live(double s){L=in[0];P=in[1];n=(int)in[2];for(int k=0;k<=100;k++)at(s,L*k/100,lm[k],lv[k]);}
EX void solve(){
  L=in[0];P=in[1];n=(int)in[2];double len=in[24+n-1];
  double Mm=0,sM=0,xM=0,Q=0,sQ=0,R2=0,defl=0;
  for(int k=0;k<=100;k++)M[k]=V[k]=0;
  // small steps (1 cm)
  int N=(int)((L+len)*100+0.5);
  for(int j=0;j<=N;j++){double s=-len+j*0.01,m,v;
    for(int k=0;k<=100;k++){at(s,L*k/100,m,v);M[k]=mx(M[k],m);V[k]=mx(V[k],ab(v));}
    double d=0;for(int i=0;i<n;i++){double a=s+in[24+i];if(a>0&&a<L){double c=mn(a,L-a);d+=P*c*(3*L*L-4*c*c)/48;}}
    defl=mx(defl,d);}
  // exact peaks: put each wheel on the critical points
  for(int i=0;i<n;i++){
    for(int j=0;j<=10000;j++){double x=L*j/10000,m,v,s=x-in[24+i];at(s,x,m,v);if(m>Mm){Mm=m;sM=s;xM=x;}}
    double e[2]={-in[24+i],L-in[24+i]};
    for(int q=0;q<2;q++){double r=react(e[q]);if(q){r=0;for(int w=0;w<n;w++){double a=e[q]+in[24+w];if(a>=-1e-9&&a<=L+1e-9)r+=P*a/L;}}
      if(r>Q){Q=r;sQ=e[q];}}
    double s2=L-in[24+i],R=0;for(int w=0;w<n;w++){double a=s2+in[24+w];if(a>=0&&a<=2*L)R+=P*(1-ab(a-L)/L);}R2=mx(R2,R);}
  // centre-midway rule
  double cg=0;for(int i=0;i<n;i++)cg+=in[24+i]/n;
  double rule=P*L/4;
  for(int k=0;k<n;k++){double s=L/2-(cg+in[24+k])/2,m,v;bool all=s>=0&&s+len<=L;
    if(all){at(s,s+in[24+k],m,v);rule=mx(rule,m);}}
  double I=in[3],Fy=in[5],h=in[8]/10,b=in[9]/10,tw=in[10]/10,tf=in[11]/10,dw=in[12]/10;
  int type=(int)in[17];double A=in[23],Aa=type?in[18]:0,ya=in[19];
  double ow=in[6]>0?in[6]/1000:(in[7]+Aa*0.785)/1000;
  double Md=ow*L*L/8,Qd=ow*L/2,Mx=Md+Mm*(1+I),Qt=Qd+Q*(1+I),My=in[4]*Mm;
  // section
  double yb=(A*h/2+Aa*ya)/(A+Aa);
  double htot=h+(type?in[20]:0);
  double Ix=in[13]+A*(h/2-yb)*(h/2-yb)+(type?in[37]+Aa*(ya-yb)*(ya-yb):0);
  double St=type?Ix/(htot-yb):in[14], Sb=type?Ix/yb:in[14];
  double Iyt=tf*b*b*b/12+(type?in[21]:0), Sl=type?Iyt/(mx(b,in[22])/2):in[16]/2;
  // LTB
  double Cb=1.35,Lu=L*100,Af=b*tf+Aa,d=htot;
  double L1=20*b/rt(Fy),L2=1380*Af*Cb/(d*Fy);
  double F1=800*Af/(Lu*d)*Cb;
  double rT=rt(Iyt/(b*tf+Aa+dw/6*tw)),sl=Lu/rT,F2;
  if(sl<=84*rt(Cb/Fy))F2=0.58*Fy;else if(sl<=188*rt(Cb/Fy))F2=(0.64-sl*sl*Fy/(1.176e5*Cb))*Fy;else F2=12000*Cb/(sl*sl);
  bool comp=Lu<=L1&&Lu<=L2;
  double Fc=comp?0.64*Fy:mn(rt(F1*F1+F2*F2),0.58*Fy), Ft=comp?0.64*Fy:0.58*Fy;
  double fa=Mx*100/St,fb=Mx*100/Sb,fc=fa+My*100/Sl,q=Qt/(h*tw),dl=defl*1e6/(2100*Ix),da=L*100/800;
  double r[]={Mm,xM,sM,Q,sQ,R2,rule,Md,Qd,Mx,Qt,My,ow*1000,Ix,St,Sb,Sl,Fc,Ft,L1,L2,F1,F2,fa,fb,fc,q,0.35*Fy,dl,da,
    mx(mx(mx(fa/Fc,fb/Ft),mx(fc/(1.2*Fc),q/(0.35*Fy))),dl/da),fa/Fc,fb/Ft,fc/(1.2*Fc),q/(0.35*Fy),dl/da};
  for(int i=0;i<36;i++)out[i]=r[i];
}
