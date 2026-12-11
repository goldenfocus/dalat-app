import { ImageResponse } from "next/og";
import { createStaticClient } from "@/lib/supabase/server";
import { automaticCover } from "@/lib/events/automatic-flyer";
import { buildCollageSourceUrl } from "@/lib/events/share-preview";
import { formatEventDateTimeLabel } from "@/lib/events/schedule-time-display";

export async function GET(_request: Request, {params}: {params: Promise<{slug: string; locale: string}>}) {
  const {slug,locale} = await params;
  const db = createStaticClient();
  if (!db) return new Response(null,{status:503});
  const {data:e} = await db.from("events")
    .select("id,title,starts_at,location_name,source_metadata,source_locale,has_private_details,fallback_image_url")
    .eq("slug",slug).eq("status","published").or("tribe_id.is.null,tribe_visibility.eq.public").maybeSingle();
  if (!e || !automaticCover(e.fallback_image_url)) return new Response(null,{status:404});
  let title = e.title;
  if (e.source_locale !== locale) {
    const {data:t} = await db.from("content_translations").select("translated_text")
      .eq("content_type","event").eq("content_id",e.id).eq("field_name","title").eq("target_locale",locale).maybeSingle();
    title = t?.translated_text || title;
  }
  const date = new Date(e.starts_at);
  const fmt = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale,{...options,timeZone:"Asia/Ho_Chi_Minh"}).format(date);
  const when = formatEventDateTimeLabel(e.source_metadata,e.starts_at,fmt({weekday:"short",month:"short",day:"numeric"}),fmt({hour:"numeric",minute:"2-digit"}));
  const venue = e.has_private_details ? null : e.location_name;
  return new ImageResponse(<div style={{display:"flex",flexDirection:"column",width:"100%",height:"100%",background:"#102b26",color:"#fff9e8"}}>
    <img src={buildCollageSourceUrl(e.fallback_image_url,800,520)} width={800} height={520} style={{objectFit:"cover"}} alt="" />
    <div style={{display:"flex",flexDirection:"column",flexGrow:1,justifyContent:"center",padding:"24px 40px"}}>
      <div style={{display:"flex",fontWeight:700,fontSize:title.length>65?40:title.length>30?52:74,lineHeight:1.08}}>{title.slice(0,130)}</div>
      <div style={{display:"flex",fontSize:40,marginTop:20,color:"#ffe0a1"}}>{when}</div>
      {venue && <div style={{display:"flex",fontSize:32,marginTop:12}}>{venue.slice(0,100)}</div>}
      <div style={{display:"flex",fontSize:24,marginTop:28}}>ĐàLạt.app</div>
    </div></div>,{width:800,height:1000,headers:{"Cache-Control":"public, max-age=0, s-maxage=60"}});
}
