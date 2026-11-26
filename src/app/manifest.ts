import type { MetadataRoute } from 'next';
export default function manifest(): MetadataRoute.Manifest {
 return {name:'YZ Farm Life',short_name:'YZ Farm Life',description:'Kehidupan petani di Pasirluyu, Bandung',start_url:'/game',display:'standalone',background_color:'#f7f8f1',theme_color:'#153f32',icons:[{src:'/brand/yz-app-192.png',sizes:'192x192',type:'image/png'}]};
}
