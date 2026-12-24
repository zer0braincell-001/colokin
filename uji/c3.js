// Uji papan ESP32-C3 SuperMini, MPU6050, LiPo, dan TP4056. Jalankan: node uji/c3.js
for (const f of ['bahasa', 'rangkaian', 'pelajaran']) require('../' + f + '.js');
const {kompilasi,Mesin}=Bahasa,{Rangkaian,lubang,T}=Rkt;let gagal=0;const ok=(n,c,x='')=>{if(!c){gagal++;console.log('GAGAL',n,x)}else if(process.env.V)console.log('ok',n,x)};
const meja=()=>{Rkt.aturPapan(400);const S=new Rangkaian(),e=S.tambah('esp',lubang('esp','c5'));if(typeof e==='string')throw e;return S};
const lari=(S,src,ms=60,tiap)=>{let o='',c=[];S.cetak=s=>o+=s;S.catatan=s=>c.push(s);S.mulaiUlang();const m=new Mesin(kompilasi(src,S.otak),S);while(m.us<ms*1000){tiap?.(m.us/1000);const u=m.us;m.langkah(16667);S.waktu(m.us,m.us-u)}return{o,c,m}};
// bahasa 32 bit
const e=x=>lari(meja(),`void setup(){Serial.begin(115200);Serial.print(${x});}void loop(){}`).o;
for(const[x,y]of[['200*200','40000'],['32767+1','32768'],['60*60*24','86400'],['(int16_t)40000','-25536'],['sizeof(int)','4'],['2147483647+1','-2147483648'],['1<<20','1048576'],['A3','3'],['SDA','8'],['(short)1+(short)32767','32768'],['degrees(atan2(1.0,1.0))','45.00'],['-1<1u','0']])ok(x,e(x)===y,e(x)+' vs '+y);
ok('printf',lari(meja(),`void setup(){Serial.begin(115200);Serial.printf("{\\"t\\":%d,\\"q\\":[%.3f],\\"x\\":%04X}\\n",7,1.5,255);}void loop(){}`).o==='{"t":7,"q":[1.500],"x":00FF}\n');
const salah=(s,o,p)=>{try{kompilasi(s,o);ok('harus gagal '+p,false)}catch(x){ok(p,x.message.includes(p),x.message)}},R='\nvoid setup(){}void loop(){}';
salah('#include <WiFi.h>'+R,'c3','WiFi');salah('#include <Servo.h>'+R,'c3','ESP32Servo');salah('void setup(){pinMode(LED_BUILTIN,OUTPUT);}void loop(){}','c3','angka 8');salah('#include <Wire.h>\nvoid setup(){Wire.begin(6,7);}void loop(){}','uno','A4');salah('void setup(){Serial.printf("a");}void loop(){}','uno','Uno');
{let g='';try{lari(meja(),'void setup(){pinMode(13,OUTPUT);}void loop(){}')}catch(x){g=x.message}ok('pin 13 tidak ada',/tidak punya pin 13/.test(g),g)}
// posisi kaki, dilihat dari sisi chip dengan USB di kiri: bawah 5..21, atas 5V G 3.3 4 3 2 1 0
{const S=meja(),p=S.esp,k=Rkt.KAT.esp.kaki,di=h=>k[p.h.indexOf(h)];ok('baris bawah',['c5','c6','c7','c8','c9','c10','c11','c12'].map(di).map(parseFloat).join()==='5,6,7,8,9,10,20,21');ok('baris atas',['g5','g6','g7','g8','g9','g10','g11','g12'].map(di).join()==='5V,G,3.3,4,3,2,1,0',['g5','g6','g7','g8','g9','g10','g11','g12'].map(di).join())
 ok('lebar 15,24 mm',Math.abs(T.get('c5').z-T.get('g5').z)===6);ok('sama',S.sama('i7','3V3')&&S.sama('a6','D6')&&S.sama('j6','GND1')&&S.kakiOtak('i7')==='3.3');
 ok('tolak uno',/Uno sedang/.test(S.kabel('D8','j20')));ok('otak satu',typeof S.tambah('esp',lubang('esp','c20'))==='string');
 const H=S.uji();ok('3V3',Math.abs(H.V('3V3')-3.3)<.02,H.V('3V3'));ok('high 3,3',Math.abs(S.uji({4:1}).V('D4')-3.3)<.02);ok('pullup',S.uji({3:'pull'}).V('D3')>3.2);S.hapus(p.id);ok('kembali uno',S.otak==='uno'&&S.uji().V('5V')>4.9)}
{Rkt.aturPapan(400);const S=new Rangkaian();S.kabel('5V','T+1');ok('uno berkabel',/Lepas dulu/.test(S.tambah('esp',lubang('esp','c5'))))}
// LED 220 ohm di GPIO4 (kolom 8 atas)
{const S=meja();S.tambah('res',['h8','h14'],{ohm:220});S.tambah('led',['i14','i15']);S.kabel('j15','j6');const i=S.uji({4:1}).led[S.parts.at(-1).id],t=(3.3-1.7)/(220+20+15)*1000;ok('LED C3',Math.abs(i-t)<.3,i+' vs '+t);console.log('LED merah 220 ohm di GPIO4:',i.toFixed(1),'mA');ok('bersih',!S.periksa().length,JSON.stringify(S.periksa()))}
// 5V ke GPIO
{const S=meja();S.kabel('j5','a5');ok('5V ke pin',S.periksa().some(x=>/GPIO5 kemasukan/.test(x.k)))}
{const S=meja();S.kabel('j5','j7');ok('5V ke 3V3',S.periksa().some(x=>/tersambung/.test(x.k)&&x.lv===2))}
{const S=meja();S.tambah('btn',['f20','f22','e20','e22']);S.kabel('a9','a20');ok('GPIO9 khusus',S.periksa().some(x=>/GPIO9/.test(x.k)))}
// MPU6050
const pasangMpu=S=>{const p=S.tambah('mpu',lubang('mpu','j20'));S.kabel('i20','i7');S.kabel('i21','i6');S.kabel('i22','b7');S.kabel('i23','b6');return p};
const KODE=`#include <Wire.h>
int16_t b(){ int h=Wire.read(); return (h<<8)|Wire.read(); }
void setup(){ Serial.begin(115200); Wire.begin(6,7); for(int a=1;a<127;a++){Wire.beginTransmission(a); if(Wire.endTransmission()==0) Serial.println(a,HEX);} 
 Wire.beginTransmission(0x68);Wire.write(0x75);Wire.endTransmission(false);Wire.requestFrom(0x68,1);Serial.println(Wire.read(),HEX);
 Wire.beginTransmission(0x68);Wire.write(0x3B);Wire.endTransmission(false);Wire.requestFrom(0x68,6);Serial.println(b());
 Wire.beginTransmission(0x68);Wire.write(0x6B);Wire.write(0);Wire.endTransmission();}
void loop(){ Wire.beginTransmission(0x68);Wire.write(0x3B);Wire.endTransmission(false);Wire.requestFrom(0x68,14); int16_t x=b(),y=b(),z=b(),t=b(),p=b(),q=b(),r=b(); Serial.printf("%.2f %.2f %.2f %.1f %.1f %.1f %.1f\\n",x/16384.0,y/16384.0,z/16384.0,t/340.0+36.53,p/131.0,q/131.0,r/131.0); delay(20);}`;
{const S=meja(),p=pasangMpu(S);const h=lari(S,KODE,400);const b=h.o.trim().split('\n');console.log('MPU:',b.slice(0,3).join(' | '),'|',b.at(-1));ok('pindai',b[0]==='68'&&b[1]==='68');ok('tidur=0',b[2]==='0',b[2]);const v=b.at(-1).split(' ').map(Number);ok('datar 1 g',Math.abs(v[2]-1.03)<.03&&Math.abs(v[0])<.05,v+'');ok('suhu',Math.abs(v[3]-31)<.5);ok('tanpa catatan',!h.c.length,h.c[0]);ok('bersih',!S.periksa(S.hasil()).length,JSON.stringify(S.periksa(S.hasil())));
 p.v.dongak=30;const v2=lari(S,KODE,1500).o.trim().split('\n').at(-1).split(' ').map(Number);ok('dongak 30',Math.abs(v2[0]-.52)<.03&&Math.abs(v2[2]-.896)<.03,v2+'');
 p.v.dongak=0;p.v.arah=0;const w=lari(S,KODE,900,t=>{p.v.arah=t>300?90:0}).o.trim().split('\n').slice(3).map(q=>+q.split(' ')[6]);ok('gyro Z saat berputar',Math.max(...w)>150,Math.max(...w));const luas=w.reduce((a,x)=>a+(x+.8)*.021,0);console.log('integral gyro Z untuk putaran 90 derajat:',luas.toFixed(1));}
{const S=meja();const p=S.tambah('mpu',lubang('mpu','j20'));S.kabel('i20','i7');S.kabel('i21','i6');S.kabel('i22','b6');S.kabel('i23','b7');const h=lari(S,KODE,50);ok('SDA SCL tertukar',h.c.some(x=>/tertukar/.test(x)),h.c+'')}
{const S=meja(),p=pasangMpu(S);S.kabel('i26','h20');const h=lari(S,KODE,50);ok('AD0 HIGH = 0x69',h.o.startsWith('69'),h.o.slice(0,10))}
{Rkt.aturPapan(400);const S=new Rangkaian();S.tambah('mpu',lubang('mpu','j10'));S.kabel('5V','i10');S.kabel('GND3','i11');S.kabel('A5','i12');S.kabel('A4','i13');const h=lari(S,KODE.replace('6,7','').replace(/Serial.printf\(.*?\);/,'Serial.println(z/16384.0);').replace('int16_t x=b(),y=b(),z=b(),t=b(),p=b(),q=b(),r=b();','int16_t x=b(),y=b(),z=b();'),100);ok('MPU di Uno',h.o.startsWith('68\n68\n0\n1.0'),h.o.slice(0,30))}
// LiPo dan TP4056
const daya=(mah,rp,isi=.6)=>{const S=meja(),b=S.tambah('lip',null,{mah,isi}),t=S.tambah('tpc',null,{rprog:rp});S.kabel(b.id+'.P',t.id+'.BP');S.kabel(b.id+'.N',t.id+'.BN');S.kabel(t.id+'.OP','j5');S.kabel(t.id+'.ON','j6');return{S,b,t,e:S.esp}};
{const{S,b,t,e}=daya('500','4.7');{const p=S.periksa(S.hasil());console.log('USB + LiPo:',p.map(x=>x.k+' '+x.s.slice(95,150)));ok('usb ke lipo',p.some(x=>/langsung ke LiPo/.test(x.k)&&x.lv===2)&&!p.some(x=>/Korsleting/.test(x.k)))}e.v.usb=false;S.ubah();let H=S.hasil();console.log('LiPo 60%: 5V',H.V('5V').toFixed(2),'3V3',H.V('3V3').toFixed(2),'arus',H.bat[b.id].toFixed(0),'mA');ok('jalan baterai',S.hidup()&&Math.abs(H.V('3V3')-3.3)<.03);ok('bersih',!S.periksa(H).length,JSON.stringify(S.periksa(H)));
 t.v.usb=true;S.ubah();H=S.hasil();console.log('cas:',H.tp[t.id].cas.toFixed(0),'mA, ke sel',(-H.bat[b.id]).toFixed(0),'mA, V sel',(H.V(b.id+'.P')-H.V(b.id+'.N')).toFixed(2));ok('cas 255',Math.abs(H.tp[t.id].cas-255)<3);b.v.isi=1;S.ubah();H=S.hasil();console.log('arus ke sel saat 100%:',(-H.bat[b.id]).toFixed(0),'mA');ok('penuh berhenti',-H.bat[b.id]<30,-H.bat[b.id]);
 t.v.usb=false;b.v.isi=.02;S.ubah();H=S.hasil();console.log('LiPo 2%: 3V3',H.V('3V3').toFixed(2));b.v.isi=0;e.v.wifi=true;S.ubah();H=S.hasil();console.log('LiPo 0% + WiFi: 3V3',H.V('3V3').toFixed(2));ok('drop',H.V('3V3')<3);}
{const{S}=daya('500','1.2');ok('cas 1A di 500 mAh',S.periksa().some(x=>/terlalu besar/.test(x.k)&&/4,7/.test(x.s)),JSON.stringify(S.periksa()))}
{const S=meja(),b=S.tambah('lip'),t=S.tambah('tpc');S.kabel(b.id+'.P',t.id+'.BN');S.kabel(b.id+'.N',t.id+'.BP');ok('LiPo terbalik',S.periksa().some(x=>/terbalik/.test(x.k)))}
{const{S,b,t,e}=daya('1000','2.4');e.v.usb=false;S.kabel(t.id+'.OP',t.id+'.ON');const H=S.hasil();ok('proteksi 3 A',H.tp[t.id].putus&&Math.abs(H.bat[b.id])<1,H.bat[b.id])}
{const{S,e,b}=daya('500','4.7');e.v.usb=false;S.wires=S.wires.slice(0,2);S.ubah();ok('mati tanpa daya',!S.hidup());const q=S.simpan(),Z=new Rangkaian();Z.muat(q);ok('simpan',Z.simpan()===q)}
{const{S,t,e}=daya('500','4.7');S.wires=S.wires.filter(w=>w.a!==t.id+'.OP'&&w.b!==t.id+'.OP');const q=S.tambah('skl',lubang('skl','c16'));S.kabel(t.id+'.OP','a17');S.kabel('a18','j5');const ada=()=>S.periksa(S.hasil()).some(x=>/langsung ke LiPo/.test(x.k));S.ubah();ok('saklar mati aman',!ada());q.v.kanan=true;S.ubah();ok('saklar nyala + USB bahaya',ada());e.v.usb=false;S.ubah();ok('baterai lewat saklar',S.hidup()&&!ada());q.v.kanan=false;S.ubah();ok('saklar mati = padam',!S.hidup())}
{const st=Materi.statBaru(),S=meja(),D=Math.PI/360,kirim=(t,yaw,naik)=>{const a=Math.cos(yaw*D),b=Math.sin(yaw*D),c=Math.cos(naik*D),d=Math.sin(naik*D);Materi.catatSeri(S,st,JSON.stringify({t,q:[a*c,a*d,b*d,b*c],ts:t*33})+'\n')};for(let i=1;i<=10;i++)kirim(i,-i*.5,0);ok('kanan = x naik',Math.abs(st.layar.x-160-4.5*320/35)<.5,st.layar.x);for(let i=11;i<=20;i++)kirim(i,-5,(i-10)*.5);ok('naik = y turun',Math.abs(100-st.layar.y-5*320/35)<.5,st.layar.y);kirim(1,0,0);ok('mulai ulang ke tengah',st.layar.x===160)}
{const S=meja();S.tambah('pot',lubang('pot','a20'));S.kabel('b20','j6');S.kabel('b21','j9');S.kabel('b22','j7');const h=lari(S,'void setup(){Serial.begin(115200);Serial.print(analogReadMilliVolts(3));Serial.print(" ");Serial.print(analogRead(3));}void loop(){}');console.log('ADC pot tengah:',h.o);ok('mV',Math.abs(+h.o.split(' ')[0]-1650)<15,h.o)}
console.log(gagal ? gagal + ' GAGAL' : 'C3 LOLOS'); process.exitCode = gagal ? 1 : 0;
