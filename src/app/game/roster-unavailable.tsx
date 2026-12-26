/** Fail closed: never render legacy residents when the reviewed 248-person roster is missing. */
export default function RosterUnavailable(){
 return <main style={{maxWidth:560,margin:"10vh auto",padding:"2rem",fontFamily:"system-ui, sans-serif"}}>
  <h1>Kebun belum bisa dibuka</h1>
  <p>Daftar warga belum bisa dimuat. Tunggu sebentar, lalu muat ulang halaman ini.</p>
 </main>;
}
