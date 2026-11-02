import { getKey } from './userKeys';
// ============================================================================
// HFD Studio - Stock Nature Image Engine (Pexels -> Pixabay -> Openverse -> Wikimedia)
// ============================================================================

export interface StockImageResult {
  dataUrl: string;
  source: 'pexels' | 'pixabay' | 'openverse' | 'wikimedia';
  credit: string;
  id: string;
}

export class StockImageEngine {
  private async fetchImageAsDataUrl(url: string, timeoutMs: number = 8000, maxSizeBytes: number = 6 * 1024 * 1024, requireJpeg: boolean = false): Promise<{ dataUrl: string; mime: string } | null> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'HFDStudio/1.0 (https://ais-pre-yw6wezh22mqyjkijdxwzxl-635622716683.europe-west2.run.app)'
        }
      });

      if (!response.ok) return null;

      const contentType = (response.headers.get('content-type') || 'image/jpeg').toLowerCase();
      if (requireJpeg && !contentType.includes('jpeg') && !contentType.includes('jpg')) {
        return null;
      }

      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      if (buffer.length < 1000 || buffer.length > maxSizeBytes) return null;

      return {
        dataUrl: `data:${contentType};base64,${buffer.toString('base64')}`,
        mime: contentType
      };
    } catch {
      clearTimeout(timer);
      return null;
    }
  }

  private async fetchFromPexels(query: string, excludeIds: string[], category?: string): Promise<StockImageResult | null> {
    const apiKey = getKey('pexels') || '';
    if (!apiKey || apiKey.trim().length === 0) {
      console.log('[stock] pexels skipped (no key)');
      return null;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);

    try {
      const randomPage = Math.floor(Math.random() * 4) + 1;
      const endpoint = `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&orientation=portrait&size=large&per_page=20&page=${randomPage}`;
      const res = await fetch(endpoint, {
        signal: controller.signal,
        headers: { Authorization: apiKey }
      });

      if (!res.ok) {
        console.log('[stock] pexels skipped (api error or empty)');
        return null;
      }

      const data: any = await res.json();
      const photos = Array.isArray(data?.photos) ? data.photos : [];
      if (photos.length === 0) {
        console.log('[stock] pexels skipped (no results)');
        return null;
      }

      const personRegex = /(?<![a-z])(woman|women|girl|girls|man|men|boy|boys|child|children|kid|kids|people|person|crowd|couple|family|portrait|model)(?![a-z])/i;
      let filteredPhotos = photos;
      if (category === 'islamic') {
        filteredPhotos = photos.filter((p: any) => {
          const alt = String(p.alt || '');
          const url = String(p.url || '');
          return !personRegex.test(alt) && !personRegex.test(url);
        });
        if (filteredPhotos.length === 0) {
          console.log('[stock] pexels skipped (all filtered out for islamic)');
          return null;
        }
      }

      const candidates = filteredPhotos.filter((p: any) => !excludeIds.includes(String(p.id)));
      const pool = candidates.length > 0 ? candidates : filteredPhotos;
      const chosen = pool[Math.floor(Math.random() * pool.length)];

      const imgUrl = chosen?.src?.large2x || chosen?.src?.large || chosen?.src?.original;
      if (!imgUrl) return null;

      const resImg = await this.fetchImageAsDataUrl(imgUrl, 8000, 6 * 1024 * 1024, false);
      if (!resImg) return null;

      const photographer = chosen.photographer ? chosen.photographer.trim() : '';
      const credit = photographer ? `Photo by ${photographer} on Pexels` : 'Pexels';

      return {
        dataUrl: resImg.dataUrl,
        source: 'pexels',
        credit,
        id: String(chosen.id)
      };
    } catch {
      clearTimeout(timer);
      console.log('[stock] pexels skipped (fetch timeout or error)');
      return null;
    }
  }

  private async fetchFromPixabay(query: string, excludeIds: string[], category?: string): Promise<StockImageResult | null> {
    const apiKey = getKey('pixabay') || '';
    if (!apiKey || apiKey.trim().length === 0) {
      console.log('[stock] pixabay skipped (no key)');
      return null;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);

    try {
      const endpoint = `https://pixabay.com/api/?key=${encodeURIComponent(apiKey)}&q=${encodeURIComponent(query)}&image_type=photo&orientation=vertical${category === 'islamic' ? '' : '&category=nature'}&min_width=1080&safesearch=true&per_page=30`;
      const res = await fetch(endpoint, { signal: controller.signal });

      if (!res.ok) {
        console.log('[stock] pixabay skipped (api error)');
        return null;
      }

      const data: any = await res.json();
      const hits = Array.isArray(data?.hits) ? data.hits : [];
      if (hits.length === 0) {
        console.log('[stock] pixabay skipped (no results)');
        return null;
      }

      const candidates = hits.filter((h: any) => !excludeIds.includes(String(h.id)));
      const pool = candidates.length > 0 ? candidates : hits;
      const top10 = pool.slice(0, 10);
      const chosen = top10[Math.floor(Math.random() * top10.length)];

      const imgUrl = chosen?.largeImageURL || chosen?.webformatURL;
      if (!imgUrl) return null;

      const resImg = await this.fetchImageAsDataUrl(imgUrl, 8000, 6 * 1024 * 1024, false);
      if (!resImg) return null;

      const user = chosen.user ? chosen.user.trim() : '';
      const credit = user ? `Photo by ${user} on Pixabay` : 'Pixabay';

      return {
        dataUrl: resImg.dataUrl,
        source: 'pixabay',
        credit,
        id: String(chosen.id)
      };
    } catch {
      clearTimeout(timer);
      console.log('[stock] pixabay skipped (fetch timeout or error)');
      return null;
    }
  }

  private async fetchFromOpenverse(query: string, excludeIds: string[], category?: string): Promise<StockImageResult | null> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);

    try {
      const randomPage = Math.floor(Math.random() * 4) + 1;
      const endpoint = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(query)}&category=photograph&license_type=commercial&aspect_ratio=tall&size=large&page_size=20&page=${randomPage}`;
      const res = await fetch(endpoint, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'HFDStudio/1.0 (https://ais-pre-yw6wezh22mqyjkijdxwzxl-635622716683.europe-west2.run.app)'
        }
      });

      if (!res.ok) {
        console.log('[stock] openverse skipped (api error)');
        return null;
      }

      const data: any = await res.json();
      const results = Array.isArray(data?.results) ? data.results : [];
      if (results.length === 0) {
        console.log('[stock] openverse skipped (no results)');
        return null;
      }

      const personRegex = /(?<![a-z])(woman|women|girl|girls|man|men|boy|boys|child|children|kid|kids|people|person|crowd|couple|family|portrait|model)(?![a-z])/i;
      let filteredResults = results;
      if (category === 'islamic') {
        filteredResults = results.filter((r: any) => {
          const title = String(r.title || '');
          const tags = Array.isArray(r.tags)
            ? r.tags.map((t: any) => (typeof t === 'string' ? t : t?.name || '')).join(' ')
            : String(r.tags || '');
          return !personRegex.test(title) && !personRegex.test(tags);
        });
        if (filteredResults.length === 0) {
          console.log('[stock] openverse skipped (all filtered out for islamic)');
          return null;
        }
      }

      const candidates = filteredResults.filter((r: any) => !excludeIds.includes(String(r.id || r.url)));
      const pool = candidates.length > 0 ? candidates : filteredResults;

      for (const chosen of pool.slice(0, 10)) {
        const imgUrl = chosen?.url;
        if (!imgUrl) continue;

        const resImg = await this.fetchImageAsDataUrl(imgUrl, 8000, 6 * 1024 * 1024, true);
        if (resImg) {
          const creator = chosen.creator ? chosen.creator.trim() : 'Unknown';
          const license = chosen.license ? chosen.license.toUpperCase() : 'Openverse';
          const credit = `${creator} (${license})`;

          return {
            dataUrl: resImg.dataUrl,
            source: 'openverse',
            credit,
            id: String(chosen.id || imgUrl)
          };
        }
      }

      console.log('[stock] openverse skipped (no valid jpeg within constraints)');
      return null;
    } catch {
      clearTimeout(timer);
      console.log('[stock] openverse skipped (fetch timeout or error)');
      return null;
    }
  }

  private async searchWikimediaStage(searchQuery: string, excludeIds: string[]): Promise<StockImageResult | null> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);

    try {
      const endpoint = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(searchQuery)}&gsrnamespace=6&gsrlimit=30&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiurlwidth=1500&format=json&origin=*`;

      const res = await fetch(endpoint, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'HFDStudio/1.0 (https://ais-pre-yw6wezh22mqyjkijdxwzxl-635622716683.europe-west2.run.app)'
        }
      });

      if (!res.ok) return null;

      const data: any = await res.json();
      const pagesObj = data?.query?.pages || {};
      const pages = Object.values(pagesObj) as any[];

      if (pages.length === 0) return null;

      const forbiddenRegex = /(?<![a-z])(maps?|plans?|paintings?|drawings?|engravings?|sketch(?:es)?|posters?|logos?|diagrams?|flags?|coat of arms|books?|pages?|scans?|manuscripts?|stamps?|statues?|portraits?|buildings?|church(?:es)?|museums?)(?![a-z])/i;

      const validCandidates = pages.filter((page: any) => {
        if (!page?.pageid) return false;
        if (excludeIds.includes(String(page.pageid))) return false;

        const title = page.title || '';
        if (forbiddenRegex.test(title)) return false;

        const info = page?.imageinfo?.[0];
        if (!info) return false;

        const mime = (info.mime || '').toLowerCase();
        if (!mime.includes('jpeg') && !mime.includes('jpg')) return false;

        const width = Number(info.width) || 0;
        const height = Number(info.height) || 0;
        if (width < 1500 || height < 1000) return false;

        const categoriesStr = typeof info.extmetadata?.Categories === 'string' 
          ? info.extmetadata.Categories 
          : Array.isArray(info.extmetadata?.Categories) 
            ? info.extmetadata.Categories.join(' ') 
            : '';
        
        if (/maps|paintings|map|painting/i.test(categoriesStr)) {
          return false;
        }

        return true;
      });

      if (validCandidates.length === 0) return null;

      const topCandidates = validCandidates.slice(0, 8);
      const chosen = topCandidates[Math.floor(Math.random() * topCandidates.length)];
      const imgInfo = chosen?.imageinfo?.[0];
      const imgUrl = imgInfo?.thumburl || imgInfo?.url;

      if (!imgUrl) return null;

      const resImg = await this.fetchImageAsDataUrl(imgUrl, 8000, 6 * 1024 * 1024, false);
      if (!resImg) return null;

      return {
        dataUrl: resImg.dataUrl,
        source: 'wikimedia',
        credit: 'Wikimedia Commons',
        id: String(chosen.pageid)
      };
    } catch {
      clearTimeout(timer);
      return null;
    }
  }

  async getStockImage(query: string, excludeIds: string[] = [], category: 'nature' | 'islamic' = 'nature'): Promise<StockImageResult | null> {
    const cleanQuery = (query || 'peaceful nature landscape').trim();

    // 1) Pexels (if PEXELS_API_KEY exists)
    try {
      const pexelsRes = await this.fetchFromPexels(cleanQuery, excludeIds, category);
      if (pexelsRes) return pexelsRes;
    } catch (e) {
      console.warn('[Pexels Exception]:', e);
    }

    // 2) Pixabay (if PIXABAY_API_KEY exists)
    try {
      const pixabayRes = await this.fetchFromPixabay(cleanQuery, excludeIds, category);
      if (pixabayRes) return pixabayRes;
    } catch (e) {
      console.warn('[Pixabay Exception]:', e);
    }

    // 3) Openverse (no key)
    try {
      const openverseRes = await this.fetchFromOpenverse(cleanQuery, excludeIds, category);
      if (openverseRes) return openverseRes;
    } catch (e) {
      console.warn('[Openverse Exception]:', e);
    }

    // 4) Wikimedia 3 Stages
    console.log(`[stock] openverse failed/empty - falling back to Wikimedia Commons (category: ${category})`);
    
    // Islamic category specific logic
    if (category === 'islamic') {
      const queries = [cleanQuery, 'mosque interior', 'mosque minaret', 'islamic geometric pattern', 'mosque dome', 'islamic calligraphy wall'];
      
      for (const q of queries) {
        // Stage a: Featured
        const stageARes = await this.searchWikimediaStage(`incategory:"Featured pictures on Wikimedia Commons" ${q} photograph -map -painting -drawing -engraving -diagram -poster -logo -people -woman -man -portrait -crowd`, excludeIds);
        if (stageARes) return stageARes;
        
        // Stage b: Quality
        const stageBRes = await this.searchWikimediaStage(`incategory:"Quality images" ${q} photograph -map -painting -drawing -engraving -diagram -poster -logo -people -woman -man -portrait -crowd`, excludeIds);
        if (stageBRes) return stageBRes;

        // Stage c: General
        const stageCRes = await this.searchWikimediaStage(`${q} photograph -map -painting -drawing -engraving -diagram -poster -logo -people -woman -man -portrait -crowd`, excludeIds);
        if (stageCRes) return stageCRes;
      }
      
      return null;
    }

    // Default Nature Logic
    // Stage a: Featured pictures
    const stageARes = await this.searchWikimediaStage(`incategory:"Featured pictures on Wikimedia Commons" ${cleanQuery} landscape`, excludeIds);
    if (stageARes) return stageARes;

    // Stage b: Quality images
    const stageBRes = await this.searchWikimediaStage(`incategory:"Quality images" ${cleanQuery} landscape`, excludeIds);
    if (stageBRes) return stageBRes;

    // Stage c: General search with negative keywords
    const stageCRes = await this.searchWikimediaStage(`${cleanQuery} landscape photograph -map -painting -drawing -engraving -diagram -poster -logo`, excludeIds);
    if (stageCRes) return stageCRes;

    // Fallback general query if cleanQuery was specific
    if (cleanQuery !== 'peaceful nature landscape') {
      const fallbackRes = await this.searchWikimediaStage('peaceful nature landscape photograph -map -painting -drawing -engraving -diagram -poster -logo', excludeIds);
      if (fallbackRes) return fallbackRes;
    }

    console.log('[stock] wikimedia failed/empty - all sources exhausted');
    return null;
  }
}

export const stockImageEngine = new StockImageEngine();
