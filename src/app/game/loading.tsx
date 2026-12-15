import Image from "next/image";

export default function GameLoading() {
  return <main className="relative isolate grid min-h-dvh place-items-center overflow-hidden bg-[#183122] px-6 text-center text-[#fff3d5]" aria-busy="true">
    <Image src="/game/assets/pasirluyu/loading-poster.webp" alt="" fill preload sizes="100vw" className="object-cover opacity-60" aria-hidden="true"/>
    <div className="relative rounded-2xl bg-[#142318cc] px-6 py-5">
      <p className="text-3xl font-bold">YZ Farm Life</p>
      <p className="mt-2" role="status">Menyiapkan kebunmu…</p>
    </div>
  </main>;
}
