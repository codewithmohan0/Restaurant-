import { useState } from 'react';
import { Folder, Plus, Search, Trash2, Upload } from 'lucide-react';
import { LIBRARY_FOLDERS } from '../../data/catalog';
import { AssetRecord, LibraryFolder, MenuItem, RestaurantProfile, TemplateItem } from '../../types/platform';

interface LibraryViewProps {
  restaurant: RestaurantProfile;
  assets: AssetRecord[];
  menuItems: MenuItem[];
  templates: TemplateItem[];
  onUseTemplate: (template: TemplateItem) => void;
  onAddAsset: (asset: AssetRecord) => void;
  onDeleteAsset: (assetId: string) => void;
  onRenameAsset: (assetId: string, newName: string) => void;
  onAddMenuItem: (item: MenuItem) => void;
  onDeleteMenuItem: (itemId: string) => void;
}

export function LibraryView({
  restaurant,
  assets,
  menuItems,
  templates,
  onUseTemplate,
  onAddAsset,
  onDeleteAsset,
  onRenameAsset,
  onAddMenuItem,
  onDeleteMenuItem,
}: LibraryViewProps) {
  const [section, setSection] = useState<'files' | 'menu' | 'templates'>('files');
  const [folder, setFolder] = useState<LibraryFolder | 'all'>('all');
  const [search, setSearch] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [dragOver, setDragOver] = useState(false);

  // Menu form
  const [dishName, setDishName] = useState('');
  const [dishCategory, setDishCategory] = useState('Main Course');
  const [dishPrice, setDishPrice] = useState('');
  const [dishDesc, setDishDesc] = useState('');

  const filteredAssets = assets.filter((a) => {
    if (folder !== 'all' && a.folder !== folder) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return a.name.toLowerCase().includes(q) || a.tags.toLowerCase().includes(q);
    }
    return true;
  });

  function processFiles(fileList: FileList | null) {
    if (!fileList) return;
    setUploadError('');
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf', 'video/mp4'];
    Array.from(fileList).forEach((file) => {
      if (!allowed.includes(file.type)) {
        setUploadError(`Unsupported file type: ${file.name}. Use JPG, PNG, WebP, GIF, PDF, or MP4.`);
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setUploadError(`${file.name} exceeds the 5 MB upload validation limit.`);
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const targetFolder: LibraryFolder = folder === 'all' ? 'food-images' : folder;
        onAddAsset({
          assetId: `asset-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          restaurantId: restaurant.restaurantId,
          ownerId: restaurant.ownerId,
          name: file.name,
          folder: targetFolder,
          mimeType: file.type,
          sizeBytes: file.size,
          previewUrl: typeof reader.result === 'string' ? reader.result : '',
          tags: targetFolder,
          createdAtIso: new Date().toISOString(),
        });
      };
      reader.readAsDataURL(file);
    });
  }

  function handleMenuSubmit(e: React.FormEvent) {
    e.preventDefault();
    const numericPrice = Number(dishPrice);
    if (!dishName.trim() || isNaN(numericPrice) || numericPrice < 0) return;
    onAddMenuItem({
      itemId: `menu-${Date.now()}`,
      restaurantId: restaurant.restaurantId,
      ownerId: restaurant.ownerId,
      name: dishName.trim(),
      category: dishCategory,
      price: numericPrice,
      currency: 'JPY',
      description: dishDesc.trim(),
      imageUrl: assets.find((a) => a.folder === 'food-images')?.previewUrl,
      isSignature: false,
    });
    setDishName('');
    setDishPrice('');
    setDishDesc('');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">My Library</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Private path: <span className="font-mono text-xs">/restaurants/{restaurant.restaurantId}/</span>
          </p>
        </div>

        <div className="inline-flex p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800">
          <button
            onClick={() => setSection('files')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md ${
              section === 'files' ? 'bg-white dark:bg-slate-900 shadow-sm text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Files &amp; Photos ({assets.length})
          </button>
          <button
            onClick={() => setSection('menu')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md ${
              section === 'menu' ? 'bg-white dark:bg-slate-900 shadow-sm text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Verified Menu ({menuItems.length})
          </button>
          <button
            onClick={() => setSection('templates')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md ${
              section === 'templates' ? 'bg-white dark:bg-slate-900 shadow-sm text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Templates ({templates.length})
          </button>
        </div>
      </div>

      {section === 'files' ? (
        <>
          {/* Drag-and-drop uploader */}
          <label
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              processFiles(e.dataTransfer.files);
            }}
            className={`block rounded-xl border-2 border-dashed p-8 text-center cursor-pointer transition-colors ${
              dragOver
                ? 'border-blue-600 bg-blue-50/60 dark:bg-blue-950/20'
                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-[#121620] hover:border-slate-400'
            }`}
          >
            <Upload className="w-6 h-6 mx-auto text-blue-700 dark:text-blue-400" />
            <p className="mt-2 text-sm font-semibold">Drop logos, food photos, or menus here to upload</p>
            <p className="text-xs text-slate-500 mt-1">
              JPG, PNG, WebP, GIF, PDF, or MP4 · Max 5 MB per file · Saved to /{folder === 'all' ? 'food-images' : folder}/
            </p>
            <input
              type="file"
              multiple
              accept="image/*,application/pdf,video/mp4"
              onChange={(e) => processFiles(e.target.files)}
              className="hidden"
            />
          </label>
          {uploadError ? <p className="text-xs text-rose-600 dark:text-rose-400">{uploadError}</p> : null}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <button
                onClick={() => setFolder('all')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap ${
                  folder === 'all' ? 'bg-blue-700 text-white' : 'bg-white dark:bg-[#121620] border border-slate-200 dark:border-slate-800'
                }`}
              >
                All Folders
              </button>
              {LIBRARY_FOLDERS.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setFolder(f.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap ${
                    folder === f.id ? 'bg-blue-700 text-white' : 'bg-white dark:bg-[#121620] border border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <Folder className="w-3 h-3" />
                  {f.label}
                </button>
              ))}
            </div>

            <div className="relative shrink-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search assets..."
                className="pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#121620]"
              />
            </div>
          </div>

          {filteredAssets.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-sm text-slate-500">
              No files in this folder yet.
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {filteredAssets.map((asset) => (
                <div key={asset.assetId} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] overflow-hidden">
                  <div className="aspect-[4/3] bg-slate-100 dark:bg-[#0B0E14] overflow-hidden">
                    {asset.mimeType.startsWith('image/') && asset.previewUrl ? (
                      <img src={asset.previewUrl} alt={asset.name} referrerPolicy="no-referrer" loading="lazy" decoding="async" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-slate-500 font-mono">
                        {asset.mimeType}
                      </div>
                    )}
                  </div>
                  <div className="p-3.5 space-y-2">
                    <input
                      value={asset.name}
                      onChange={(e) => onRenameAsset(asset.assetId, e.target.value)}
                      aria-label="Rename asset"
                      className="w-full text-xs font-semibold bg-transparent border-b border-transparent hover:border-slate-300 focus:border-blue-600 focus:outline-none py-0.5"
                    />
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>{asset.folder} · {(asset.sizeBytes / 1024).toFixed(0)} KB</span>
                      <button
                        onClick={() => onDeleteAsset(asset.assetId)}
                        title="Delete file"
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : section === 'menu' ? (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleMenuSubmit} className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] p-5 space-y-3">
            <h2 className="font-display text-sm font-semibold">Add verified menu item</h2>
            <p className="text-xs text-slate-500">The AI will only reference prices entered here.</p>
            <input
              required
              placeholder="Dish name (e.g., Cheese Naan)"
              value={dishName}
              onChange={(e) => setDishName(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={dishCategory}
                onChange={(e) => setDishCategory(e.target.value)}
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
              >
                <option>Appetizer</option>
                <option>Main Course</option>
                <option>Rice &amp; Handi</option>
                <option>Sets &amp; Platters</option>
                <option>Drinks</option>
                <option>Dessert</option>
              </select>
              <input
                required
                type="number"
                min={0}
                placeholder="Price (JPY)"
                value={dishPrice}
                onChange={(e) => setDishPrice(e.target.value)}
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14] tabular-nums"
              />
            </div>
            <textarea
              rows={2}
              placeholder="Short authentic description"
              value={dishDesc}
              onChange={(e) => setDishDesc(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
            />
            <button type="submit" className="w-full py-2 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white inline-flex items-center justify-center gap-1.5">
              <Plus className="w-3.5 h-3.5" />
              Save Menu Item
            </button>
          </form>

          <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-[#0D1119] border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                <tr>
                  <th className="text-left px-4 py-3 font-medium">Item</th>
                  <th className="text-left px-4 py-3 font-medium">Category</th>
                  <th className="text-right px-4 py-3 font-medium">Verified Price</th>
                  <th className="text-right px-4 py-3 font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {menuItems.map((item) => (
                  <tr key={item.itemId}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900 dark:text-white">{item.name}</p>
                      <p className="text-xs text-slate-500">{item.description}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">{item.category}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-medium">
                      {item.currency === 'JPY' ? '¥' : `${item.currency} `}{item.price.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => onDeleteMenuItem(item.itemId)} className="text-slate-400 hover:text-rose-600">
                        <Trash2 className="w-4 h-4 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold">Ready-to-use restaurant templates</h2>
              <p className="text-xs text-slate-500 mt-1">Pick a layout, then personalize it with your own photos, menu and brand colors.</p>
            </div>
            <span className="text-xs text-slate-500">{templates.filter((t) => t.active).length} active designs</span>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {templates.filter((t) => t.active).map((tpl) => (
              <article key={tpl.templateId} className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620]">
                <div className="aspect-[4/5] bg-slate-100 dark:bg-[#0B0E14] overflow-hidden relative">
                  <img src={tpl.defaultImage} alt={tpl.name} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/10 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                    <p className="text-[10px] uppercase tracking-[0.2em] text-amber-300">{tpl.category}</p>
                    <p className="font-display text-xl font-bold leading-tight mt-1">{tpl.defaultHeadline}</p>
                    <p className="text-xs text-white/80 mt-1 line-clamp-2">{tpl.defaultSubheadline}</p>
                    {tpl.defaultOffer ? <p className="text-sm font-bold text-amber-300 mt-2">{tpl.defaultOffer}</p> : null}
                  </div>
                  {tpl.isPremium ? <span className="absolute top-3 right-3 rounded-full bg-amber-400 text-slate-950 px-2.5 py-1 text-[10px] font-bold">PREMIUM</span> : null}
                </div>
                <div className="p-3.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">{tpl.name}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{tpl.format.replace('_', ' ')}</p>
                  </div>
                  <button onClick={() => onUseTemplate(tpl)} className="shrink-0 rounded-lg bg-slate-950 dark:bg-white text-white dark:text-slate-950 px-3 py-2 text-[11px] font-semibold hover:opacity-85">Use</button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
