'use client';
import { Suspense, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import {useRouter, useSearchParams} from 'next/navigation';
import Image from 'next/image';
import FarmIcon from '@/components/farm-icon';
import BrandLogo from '@/components/brand-logo';
import { createClient } from '@/lib/supabase/browser';
export default function LoginPage(){
 return <Suspense fallback={<main className="grid min-h-dvh place-items-center" aria-busy="true"><p role="status">Menyiapkan halaman masuk…</p></main>}><Login /></Suspense>;
}

function Login(){
 const router=useRouter();
 const recovery=useSearchParams().get('mode')==='recovery';
 const [mode,setMode]=useState<'login'|'signup'|'forgot'>('login');
 const [email,setEmail]=useState('');
 const [password,setPassword]=useState('');
 const [visible,setVisible]=useState(false);
 const [message,setMessage]=useState('');
 const [failed,setFailed]=useState(false);
 const [busy,setBusy]=useState(false);
 const [recoveryStatus,setRecoveryStatus]=useState<'checking'|'ready'|'invalid'>('checking');
 const [confirmation,setConfirmation]=useState('');
 const [passwordChanged,setPasswordChanged]=useState(false);
 useEffect(()=>{
  if(!recovery || passwordChanged)return;
  let active=true;
  const client=createClient();
  const {data:{subscription}}=client.auth.onAuthStateChange((event,session)=>{
   if(active && event==='PASSWORD_RECOVERY' && session)setRecoveryStatus('ready');
   if(active && event==='SIGNED_OUT')setRecoveryStatus('invalid');
  });
  void client.auth.initialize().then(()=>{
   if(active)setRecoveryStatus(status=>status==='checking'?'invalid':status);
  },()=>{
   if(active)setRecoveryStatus('invalid');
  });
  return ()=>{active=false;subscription.unsubscribe();};
 },[recovery,passwordChanged]);
 async function submit(e:FormEvent){
  e.preventDefault();if(busy)return;setBusy(true);setMessage('');setFailed(false);
  try{
   const supabase=createClient();
   if(recovery){
    if(recoveryStatus!=='ready' || passwordChanged)return;
    if(password!==confirmation){
     setFailed(true);setMessage('Kedua kata sandi harus sama.');return;
    }
    const {error}=await supabase.auth.updateUser({password});
    if(error)throw error;
    setPasswordChanged(true);
    setPassword('');setConfirmation('');
    setMessage('Kata sandi sudah diperbarui.');
    return;
   }
   if(mode==='forgot'){
    const redirectTo=new URL('/login?mode=recovery',window.location.origin).href;
    const {error}=await supabase.auth.resetPasswordForEmail(email.trim(),{redirectTo});
    if(error && !['user_not_found','email_not_confirmed'].includes(error.code??''))throw error;
    setMessage('Jika email terdaftar, tautan untuk mengganti kata sandi akan dikirim. Buka tautannya di browser yang sama.');
    return;
   }
   if(mode==='signup'){
    const {data,error}=await supabase.auth.signUp({email,password,options:{emailRedirectTo:window.location.origin+'/login'}});
    if(error)throw error;
    if(!data.session){setMessage('Buka tautan konfirmasi di emailmu, lalu kembali untuk masuk.');return;}
   }else{
    const {error}=await supabase.auth.signInWithPassword({email,password});
    if(error)throw error;
   }
   router.replace('/game');router.refresh();
  }catch(error){
   setFailed(true);
   if(error instanceof Error && ['AuthRetryableFetchError','TimeoutError','AbortError'].includes(error.name)){
    setMessage('Layanan akun belum merespons. Coba lagi sebentar.');
   }else{
    setMessage(recovery?'Kata sandi belum bisa diperbarui. Coba kata sandi baru yang berbeda atau minta tautan lagi.':mode==='forgot'?'Tautan belum bisa dikirim. Coba lagi nanti.':mode==='signup'?'Pendaftaran gagal. Periksa email dan kata sandi, atau coba masuk jika sudah terdaftar.':'Belum bisa masuk. Periksa email dan kata sandimu. Kalau baru mendaftar, buka tautan konfirmasi di email.');
   }
  }
  finally{setBusy(false);}
 }
 return <main className="min-h-dvh grid lg:grid-cols-2">
 <section className="farm-hero relative hidden overflow-hidden p-12 text-white lg:flex lg:flex-col lg:justify-between">
 <BrandLogo dark href="/" />
 <div><p className="mb-4 text-sm font-semibold uppercase tracking-[.2em] text-[#c9e3a2]">Kota Bandung</p><h2 className="max-w-lg text-5xl font-extrabold leading-tight">Pulang ke Bandung. Hidupkan lagi kebunmu.</h2><p className="mt-6 max-w-md text-lg text-[#dce9db]">Rawat kebun di tepi sungai. Kalau sudah selesai, mampir ke warung dan kenali tetangga barumu.</p></div>
 <div className="relative z-10"><span className="farm-icon mb-4"><FarmIcon name="sprout"/></span><p className="text-sm text-[#c9e3a2]">YZ Farm Life · Bandung</p></div><Image src="/brand/farm-sunrise-photo.jpg" alt="" width={680} height={490} className="pointer-events-none absolute -bottom-20 -right-28 w-[620px] max-w-none opacity-25" aria-hidden="true"/><div aria-hidden="true" className="farm-hero-hill"/><div aria-hidden="true" className="farm-hero-hill farm-hero-hill-back"/>
 </section>
 <section className="flex min-h-dvh flex-col justify-center px-5 py-10 sm:px-10">
 <div className="mx-auto w-full max-w-md">
 <BrandLogo className="farm-login-brand" href="/" />
 <div className="relative isolate mt-4 overflow-hidden rounded-2xl bg-[#183122] px-4 py-5 text-white lg:hidden">
  <Image src="/game/assets/pasirluyu/loading-poster.webp" alt="" fill sizes="(max-width: 520px) 100vw, 448px" className="object-cover opacity-50" aria-hidden="true"/>
  <div className="relative"><p className="text-sm">Kota Bandung</p><p className="text-xl font-bold">Pulang ke Bandung. Hidupkan lagi kebunmu.</p></div>
 </div>
 <h1 className="mt-3 text-4xl font-extrabold tracking-tight">{recovery?'Atur kata sandi baru':mode==='forgot'?'Lupa kata sandi?':mode==='login'?'Selamat datang kembali':'Hari pertamamu di Bandung'}</h1>
 <p className="mt-3 mb-8 farm-muted">{recovery?(passwordChanged?'Kamu bisa melanjutkan ke game.':recoveryStatus==='checking'?'Sedang memeriksa tautan.':recoveryStatus==='invalid'?'Tautan tidak berlaku. Minta tautan baru dan buka di browser yang sama.':'Masukkan kata sandi baru untuk akunmu.'):mode==='forgot'?'Masukkan alamat email akunmu untuk meminta tautan pemulihan.':mode==='login'?'Masuk untuk melanjutkan permainanmu.':'Buat akun agar kebunmu tersimpan dan bisa kamu lanjutkan nanti.'}</p>
 {(!recovery || (recoveryStatus==='ready' && !passwordChanged))&&<form onSubmit={submit} className="grid gap-5">
 {!recovery&&<div><label htmlFor="email" className="farm-label">Alamat email</label><input id="email" required type="email" autoComplete="email" placeholder="nama@email.com" value={email} onChange={e=>setEmail(e.target.value)} className="farm-input"/></div>}
 {mode!=='forgot'&&<div><label htmlFor="password" className="farm-label">{recovery?'Kata sandi baru':'Kata sandi'}</label><div className="relative"><input id="password" required type={visible?'text':'password'} minLength={8} autoComplete={recovery||mode==='signup'?'new-password':'current-password'} placeholder="Minimal 8 karakter" value={password} onChange={e=>setPassword(e.target.value)} className="farm-input pr-20"/><button type="button" onClick={()=>setVisible(!visible)} aria-label={visible?'Sembunyikan kata sandi':'Tampilkan kata sandi'} className="absolute inset-y-0 right-2 flex min-w-11 items-center justify-center gap-1 px-3 text-sm font-semibold text-[#51745e]"><FarmIcon name={visible?'eye-off':'eye'} size={18}/><span className="sr-only">{visible?'Sembunyi':'Lihat'}</span></button></div></div>}
 {recovery&&<div><label htmlFor="confirmation" className="farm-label">Ulangi kata sandi baru</label><input id="confirmation" required type="password" autoComplete="new-password" minLength={8} value={confirmation} onChange={e=>setConfirmation(e.target.value)} className="farm-input"/></div>}
 <button disabled={busy} aria-busy={busy} className="farm-button farm-button-primary w-full">{busy&&<span className="farm-spinner" aria-hidden="true"/>}{busy?'Tunggu sebentar…':recovery?'Simpan kata sandi':mode==='forgot'?'Kirim tautan ke email':mode==='login'?'Lanjutkan ke Kebun':'Buat akun'}</button>
 </form>}
 {message&&<p role="status" aria-live="polite" className={"farm-notice mt-5 text-sm "+(failed?"farm-notice-error":"")}>{message}</p>}
 <div className="mt-7 flex flex-wrap justify-center gap-4 text-sm font-bold text-[#153f32] underline underline-offset-4">
 {recovery ? <Link href={passwordChanged?'/game':'/login'}>{passwordChanged?'Lanjut ke game':'Kembali ke login'}</Link> : <>
 <button type="button" disabled={busy} onClick={()=>{setMode(mode==='login'?'signup':'login');setMessage('');setFailed(false);setPassword('')}}>{mode==='login'?'Daftar sekarang':'Kembali ke login'}</button>
 {mode==='login'&&<button type="button" disabled={busy} onClick={()=>{setMode('forgot');setMessage('');setFailed(false);setPassword('')}}>Lupa kata sandi?</button>}
 </>}
 </div>
 <p className="mt-12 text-center text-xs farm-muted">Kebunmu tersimpan di akun ini.</p>
 </div></section></main>;
}
