import React, { useEffect, useMemo, useState, useRef } from 'react';
import { cafeService } from '../services/cafeService';
import { useRealTimeSync } from '../services/realTimeSyncService';
import { useAuth } from '../context/AuthContext';
import { CafeMenuItem } from '../types';
import { Modal } from '../common/Modal';
import { useToast } from '../context/ToastContext';
import {
  Coffee,
  Plus,
  PlusCircle,
  Clock,
  Edit3,
  Trash2,
  RefreshCw,
  RotateCcw,
  Sparkles,
  SlidersHorizontal,
  Check,
  X,
  Eye, EyeOff,
  AlertTriangle,
  UploadCloud,
  Image as ImageIcon,
  Hash,
  Percent,
  IndianRupee,
  Tag,
  ChevronDown,
} from 'lucide-react';
import { useCafeLanguage } from './useCafeLanguage';
import { translateDbText } from './dbTranslate';
import { useTenant } from '../hooks/useTenant';
import {
  CafePageHeader,
  CafeAlertBanner,
  CafeBadge,
  CafeTable,
  CafeSearchBar,
  CafeTableColumn,
  CafeMenuItemThumb,
} from './components';
import {
  CustomizationGroup,
  CustomizationOption,
  getItemCustomizations,
  saveItemCustomizations,
  removeItemCustomizations,
  getDefaultPresetsForCategory,
} from './customizationConfig';
import './CafeMenuManagement.css';

export const STANDARD_CAFE_CATEGORIES: string[] = [
  'Coffee',
  'Tea & Beverages',
  'Sandwiches & Burgers',
  'Sides & Snacks',
  'Pizzas & Pastas',
  'Bakery & Pastries',
  'Desserts',
];

export const normalizeCafeCategory = (categoryName?: string): string => {
  if (!categoryName) return 'Coffee';
  const trimmed = categoryName.trim();
  const lower = trimmed.toLowerCase();
  if (lower === 'hot coffee' || lower === 'cold coffee' || lower === 'coffee') {
    return 'Coffee';
  }
  if (lower === 'tea' || lower === 'chai' || lower === 'beverage' || lower === 'beverages' || lower === 'tea & beverages') {
    return 'Tea & Beverages';
  }
  if (lower === 'sandwich' || lower === 'sandwiches' || lower === 'burger' || lower === 'burgers' || lower === 'sandwiches & burgers') {
    return 'Sandwiches & Burgers';
  }
  if (lower === 'sides' || lower === 'snacks' || lower === 'sides & snacks') {
    return 'Sides & Snacks';
  }
  if (lower === 'pizza' || lower === 'pizzas' || lower === 'pasta' || lower === 'pastas' || lower === 'main course' || lower === 'pizzas & pastas') {
    return 'Pizzas & Pastas';
  }
  if (lower === 'bakery' || lower === 'pastry' || lower === 'pastries' || lower === 'bakery & pastries') {
    return 'Bakery & Pastries';
  }
  if (lower === 'dessert' || lower === 'desserts') {
    return 'Desserts';
  }
  return trimmed;
};

interface ItemFormData {
  businessId: number;
  categoryName: string;
  itemName: string;
  description: string;
  price: number;
  vegetarian: boolean;
  preparationTimeMins: number;
  available: boolean;
  image: string;
  hsnCode?: string;
  hsnDescription?: string;
  taxRate?: number;
  taxPreference?: 'TAXABLE' | 'EXEMPT' | 'NIL_RATED' | 'NON_GST' | string;
  taxInclusive?: boolean;
}

const emptyItem: ItemFormData = {
  businessId: 1,
  categoryName: 'Coffee',
  itemName: '',
  description: '',
  price: 180,
  vegetarian: true,
  preparationTimeMins: 5,
  available: true,
  image: '',
  hsnCode: '996331',
  hsnDescription: 'Restaurant and food service',
  taxRate: 5,
  taxPreference: 'TAXABLE',
  taxInclusive: false,
};

export const CafeMenuManagement: React.FC = () => {
  const { language, t: dict } = useCafeLanguage();
  const businessId = useTenant();
  const { user, selectedBranchId } = useAuth();
  const effectiveBranchId = useMemo(() => {
    if (selectedBranchId != null) return Number(selectedBranchId);
    if (user?.branchId != null) return Number(user.branchId);
    return undefined;
  }, [user?.branchId, selectedBranchId]);

  const [menuItems, setMenuItems] = useState<CafeMenuItem[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<CafeMenuItem | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [itemForm, setItemForm] = useState<ItemFormData>(emptyItem);
  const [backendConnected, setBackendConnected] = useState<boolean>(true);
  const [backendError, setBackendError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const { showToast } = useToast();

  // Numeric Input Strings (matched with Mobile add/edit UX so fields can be cleared cleanly)
  const [priceInput, setPriceInput] = useState<string>('');
  const [taxRateInput, setTaxRateInput] = useState<string>('5');
  const [prepTimeInput, setPrepTimeInput] = useState<string>('5');

  // Customization & Variants Editor State
  const [hasCustomizations, setHasCustomizations] = useState<boolean>(false);
  const [customizationGroups, setCustomizationGroups] = useState<CustomizationGroup[]>([]);
  const [newOptionInputs, setNewOptionInputs] = useState<Record<string, { name: string; price: string }>>({});
  const [addingGroup, setAddingGroup] = useState<boolean>(false);
  const [newGroupName, setNewGroupName] = useState<string>('');
  const [newGroupType, setNewGroupType] = useState<'single' | 'multiple'>('single');

  // Category Dropdown & Custom Category State
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState<boolean>(false);
  const [isCustomCategory, setIsCustomCategory] = useState<boolean>(false);
  const categoryDropdownRef = useRef<HTMLDivElement>(null);

  // Validation State
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (categoryDropdownRef.current && !categoryDropdownRef.current.contains(e.target as Node)) {
        setIsCategoryDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('error', 'Please upload an image file (PNG, JPG, WEBP).');
      return;
    }

    if (file.size > 3 * 1024 * 1024) {
      showToast('error', 'Image size should be less than 3MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setItemForm((prev) => ({ ...prev, image: dataUrl }));
      setFormErrors((prev) => {
        const copy = { ...prev };
        delete copy.image;
        return copy;
      });
      showToast('success', `Photo attached: ${file.name}`);
    };
    reader.readAsDataURL(file);
  };

  const validateItemForm = (data: ItemFormData) => {
    const errs: Record<string, string> = {};
    const trimmedName = (data.itemName || '').trim();
    if (!trimmedName) {
      errs.itemName = 'Dish / Beverage name is required.';
    } else if (trimmedName.length < 2) {
      errs.itemName = 'Item name must be at least 2 characters.';
    } else if (trimmedName.length > 100) {
      errs.itemName = 'Item name cannot exceed 100 characters.';
    }

    const trimmedCat = (data.categoryName || '').trim();
    if (!trimmedCat) {
      errs.categoryName = 'Category selection or name is required.';
    }

    const priceNum = Number(data.price);
    if (data.price === undefined || data.price === null || isNaN(priceNum)) {
      errs.price = 'Price is required.';
    } else if (priceNum <= 0) {
      errs.price = 'Price must be greater than ₹0.';
    } else if (priceNum > 100000) {
      errs.price = 'Price cannot exceed ₹1,00,000.';
    }

    const taxNum = Number(data.taxRate ?? 5);
    if (isNaN(taxNum) || taxNum < 0 || taxNum > 40) {
      errs.taxRate = 'Tax rate must be between 0% and 40%.';
    }

    const prepNum = Number(data.preparationTimeMins);
    if (data.preparationTimeMins !== undefined && data.preparationTimeMins !== null) {
      if (isNaN(prepNum) || prepNum < 0) {
        errs.preparationTimeMins = 'Prep time cannot be negative.';
      } else if (prepNum > 180) {
        errs.preparationTimeMins = 'Prep time cannot exceed 180 minutes.';
      }
    }

    if (data.hsnCode && data.hsnCode.trim()) {
      if (!/^\d{4,8}$/.test(data.hsnCode.trim())) {
        errs.hsnCode = 'HSN/SAC code must be between 4 and 8 digits.';
      }
    }

    if (data.image && data.image.trim()) {
      const imgTrim = data.image.trim();
      if (!/^https?:\/\/.+/i.test(imgTrim) && !imgTrim.startsWith('/') && !imgTrim.startsWith('data:')) {
        errs.image = 'Enter a valid image URL starting with http(s):// or upload a photo.';
      }
    }

    return errs;
  };

  const validateCustomizations = (groups: CustomizationGroup[]) => {
    const errs: string[] = [];
    if (groups.length === 0) {
      errs.push('Please add at least one modifier group or turn off customizations.');
    }
    groups.forEach((g, gIdx) => {
      if (!g.name.trim()) {
        errs.push(`Group #${gIdx + 1} requires a title (e.g. Size, Milk Option).`);
      }
      const validOpts = g.options.filter((o) => o.name.trim().length > 0);
      if (validOpts.length === 0) {
        errs.push(`Group "${g.name || `#${gIdx + 1}`}" must have at least one option.`);
      }
      g.options.forEach((o) => {
        if (Number(o.price) < 0) {
          errs.push(`Option "${o.name}" cannot have a negative price.`);
        }
      });
    });
    return errs;
  };

  const loadMenu = async (): Promise<boolean> => {
    try {
      const items = await cafeService.getMenuItems(businessId, undefined, effectiveBranchId);
      const normalizedItems = (Array.isArray(items) ? items : []).map((item) => ({
        ...item,
        categoryName: normalizeCafeCategory(item.categoryName),
      }));
      setMenuItems(normalizedItems);
      setBackendConnected(true);
      setBackendError(null);
      return true;
    } catch (err: any) {
      console.error('Failed to load menu items from backend:', err);
      const msg = err?.message || 'Backend server is not reachable on http://localhost:8080/api.';
      setBackendConnected(false);
      setBackendError(msg);
      setMenuItems([]);
      showToast('error', 'Backend disconnected! ' + msg);
      return false;
    } finally {
      setIsRefreshing(false);
    }
  };

  // Real-time synchronization when Admin updates menu items
  useRealTimeSync(
    ['MENU_UPDATED', 'BRANCH_UPDATED'],
    (event) => {
      if (!event.branchId || !effectiveBranchId || Number(event.branchId) === Number(effectiveBranchId)) {
        loadMenu();
      }
    },
    [effectiveBranchId, businessId]
  );

  const isRefreshingRef = useRef<boolean>(false);

  const handleRefresh = async () => {
    if (isRefreshing || isRefreshingRef.current) return;
    isRefreshingRef.current = true;
    setIsRefreshing(true);
    try {
      const ok = await loadMenu();
      if (!ok) {
        showToast('warning', backendError || 'Loaded cached menu items (backend unreachable)');
      }
    } catch (err: any) {
      console.error('Failed to refresh menu items', err);
      showToast('error', err?.message || 'Failed to refresh menu items');
    } finally {
      setIsRefreshing(false);
      isRefreshingRef.current = false;
    }
  };

  useEffect(() => {
    loadMenu();
    const refresh = () => loadMenu();
    window.addEventListener('cafe_data_updated', refresh);
    return () => window.removeEventListener('cafe_data_updated', refresh);
  }, []);

  const categories = useMemo(() => {
    const list = Array.from(new Set(menuItems.map((i) => normalizeCafeCategory(i.categoryName)))).filter(Boolean);
    return Array.from(new Set([...STANDARD_CAFE_CATEGORIES, ...list]));
  }, [menuItems]);

  const openCreate = () => {
    setEditingId(null);
    const defCat = 'Coffee';
    setItemForm({ ...emptyItem, categoryName: defCat, price: 0 });
    setPriceInput('');
    setTaxRateInput('5');
    setPrepTimeInput('5');
    setCustomizationGroups(getDefaultPresetsForCategory(defCat));
    setHasCustomizations(false);
    setAddingGroup(false);
    setNewGroupName('');
    setNewGroupType('single');
    setNewOptionInputs({});
    setIsCategoryDropdownOpen(false);
    setIsCustomCategory(false);
    setFormErrors({});
    setTouched({});
    setIsModalOpen(true);
  };

  const openEdit = (item: CafeMenuItem) => {
    setEditingId(item.id);
    const normCat = normalizeCafeCategory(item.categoryName);
    const rateVal = item.taxRate !== undefined ? item.taxRate : 5;
    const prepVal = item.preparationTimeMins ?? 5;
    setItemForm({
      businessId: item.businessId,
      categoryName: normCat,
      itemName: item.itemName,
      description: item.description || '',
      price: item.price,
      vegetarian: item.vegetarian,
      preparationTimeMins: prepVal,
      available: item.available,
      image: item.image || '',
      hsnCode: item.hsnCode || '996331',
      hsnDescription: item.hsnDescription || '',
      taxRate: rateVal,
      taxPreference: item.taxPreference || 'TAXABLE',
      taxInclusive: item.taxInclusive ?? false,
    });
    setPriceInput(item.price !== undefined && item.price !== null ? String(item.price) : '');
    setTaxRateInput(String(rateVal));
    setPrepTimeInput(String(prepVal));

    const existing = getItemCustomizations(item);
    if (existing && existing.length > 0) {
      setCustomizationGroups(JSON.parse(JSON.stringify(existing)));
      setHasCustomizations(true);
    } else {
      setCustomizationGroups(getDefaultPresetsForCategory(normCat));
      setHasCustomizations(false);
    }

    setAddingGroup(false);
    setNewGroupName('');
    setNewGroupType('single');
    setNewOptionInputs({});
    setIsCategoryDropdownOpen(false);
    setIsCustomCategory(false);
    setFormErrors({});
    setTouched({});
    setIsModalOpen(true);
  };

  const handleCategorySelect = (cat: string) => {
    setIsCustomCategory(false);
    setIsCategoryDropdownOpen(false);
    setItemForm((prev) => ({ ...prev, categoryName: cat }));
    setFormErrors((prev) => {
      const next = { ...prev };
      delete next.categoryName;
      return next;
    });
    if (hasCustomizations && customizationGroups.length === 0) {
      setCustomizationGroups(getDefaultPresetsForCategory(cat));
    }
  };

  const handleSelectCustomCategory = () => {
    setIsCustomCategory(true);
    setIsCategoryDropdownOpen(false);
    setItemForm((prev) => ({
      ...prev,
      categoryName: categories.includes(prev.categoryName) ? '' : prev.categoryName,
    }));
  };

  const handleToggleCustomizations = (val: boolean) => {
    setHasCustomizations(val);
    if (val && customizationGroups.length === 0) {
      setCustomizationGroups(getDefaultPresetsForCategory(itemForm.categoryName));
    }
  };

  const handleLoadCategoryPresets = () => {
    setCustomizationGroups(getDefaultPresetsForCategory(itemForm.categoryName));
    setHasCustomizations(true);
  };

  const handleToggleGroupType = (groupId: string) => {
    setCustomizationGroups((prev) =>
      prev.map((g) => (g.id === groupId ? { ...g, type: g.type === 'single' ? 'multiple' : 'single' } : g))
    );
  };

  const handleRemoveGroup = (groupId: string) => {
    setCustomizationGroups((prev) => prev.filter((g) => g.id !== groupId));
  };

  const handleUpdateGroupName = (groupId: string, name: string) => {
    setCustomizationGroups((prev) =>
      prev.map((g) => (g.id === groupId ? { ...g, name } : g))
    );
  };

  const handleConfirmAddGroup = () => {
    const trimmed = newGroupName.trim();
    if (!trimmed || trimmed.length < 2) {
      showToast('error', 'Group name must be at least 2 characters.');
      return;
    }
    const newGroup: CustomizationGroup = {
      id: `grp-${Date.now()}`,
      name: trimmed,
      type: newGroupType,
      required: newGroupType === 'single',
      options: [],
    };
    setCustomizationGroups((prev) => [...prev, newGroup]);
    setNewGroupName('');
    setNewGroupType('single');
    setAddingGroup(false);
  };

  const handleOptionInputChange = (groupId: string, field: 'name' | 'price', value: string) => {
    setNewOptionInputs((prev) => {
      const current = prev[groupId] || { name: '', price: '' };
      return {
        ...prev,
        [groupId]: { ...current, [field]: value },
      };
    });
  };

  const handleAddOption = (groupId: string) => {
    const inp = newOptionInputs[groupId];
    const nameStr = (inp?.name || '').trim();
    if (!nameStr || nameStr.length < 2) {
      showToast('error', 'Option name must be at least 2 characters (e.g. "Oat Milk").');
      return;
    }
    const priceStr = (inp?.price || '0').trim();
    const priceVal = parseFloat(priceStr);
    if (isNaN(priceVal) || priceVal < 0) {
      showToast('error', 'Option price must be 0 or greater.');
      return;
    }

    const newOpt: CustomizationOption = {
      id: `opt-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name: nameStr,
      price: priceVal,
    };

    setCustomizationGroups((prev) =>
      prev.map((g) => (g.id === groupId ? { ...g, options: [...g.options, newOpt] } : g))
    );
    setNewOptionInputs((prev) => ({
      ...prev,
      [groupId]: { name: '', price: '' },
    }));
  };

  const handleRemoveOption = (groupId: string, optionId: string) => {
    setCustomizationGroups((prev) =>
      prev.map((g) =>
        g.id === groupId ? { ...g, options: g.options.filter((o) => o.id !== optionId) } : g
      )
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    const parsedPrice = priceInput.trim() === '' ? NaN : Number(priceInput);
    const parsedTax = taxRateInput.trim() === '' ? 5 : Number(taxRateInput);
    const parsedPrep = prepTimeInput.trim() === '' ? 5 : Number(prepTimeInput);

    const validatedForm: ItemFormData = {
      ...itemForm,
      price: parsedPrice,
      taxRate: parsedTax,
      preparationTimeMins: parsedPrep,
    };

    // 1. Validate Form Details
    const errors = validateItemForm(validatedForm);
    setTouched({
      itemName: true,
      categoryName: true,
      price: true,
      taxRate: true,
      preparationTimeMins: true,
      hsnCode: true,
      image: true,
    });

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      const firstError = Object.values(errors)[0];
      showToast('error', firstError || 'Please correct the highlighted errors before saving.');
      return;
    }

    // 2. Validate Customizations if enabled
    if (hasCustomizations) {
      const custErrors = validateCustomizations(customizationGroups);
      if (custErrors.length > 0) {
        showToast('error', custErrors[0]);
        return;
      }
    }

    // Clear errors
    setFormErrors({});

    // Clean groups: remove empty options
    const cleanedGroups = hasCustomizations
      ? customizationGroups
          .map((g) => ({
            ...g,
            name: g.name.trim(),
            options: g.options
              .filter((o) => o.name.trim().length > 0)
              .map((o) => ({ ...o, name: o.name.trim(), price: Number(o.price) || 0 })),
          }))
          .filter((g) => g.name.length > 0 && g.options.length > 0)
      : [];

    const finalCategory = normalizeCafeCategory(itemForm.categoryName);
    const payload = {
      ...validatedForm,
      businessId,
      branchId: effectiveBranchId || (user?.branchId ? Number(user.branchId) : 1),
      itemName: itemForm.itemName.trim(),
      categoryName: finalCategory,
      price: Number(parsedPrice),
      taxRate: Number(parsedTax),
      hsnCode: (itemForm.hsnCode || '').trim() || '996331',
      preparationTimeMins: Number(parsedPrep) || 5,
      image: (itemForm.image || '').trim(),
      description: (itemForm.description || '').trim(),
      customizations: cleanedGroups,
    };

    try {
      if (editingId !== null) {
        await cafeService.updateMenuItem(editingId, payload);
        if (hasCustomizations) {
          saveItemCustomizations(editingId, cleanedGroups);
        } else {
          removeItemCustomizations(editingId);
        }
        showToast('success', 'Menu item updated successfully');
      } else {
        const created = await cafeService.createMenuItem(payload);
        if (hasCustomizations && created?.id) {
          saveItemCustomizations(created.id, cleanedGroups);
        }
        showToast('success', 'New menu item added to catalog');
      }
      setIsModalOpen(false);
      await loadMenu();
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to save menu item');
    }
  };

  const handleToggleAvailability = async (id: number, currentAvailable: boolean) => {
    try {
      await cafeService.updateAvailability(id, !currentAvailable);
      showToast('success', `Item marked as ${!currentAvailable ? 'Available' : 'Sold Out'}`);
      await loadMenu();
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to update availability');
    }
  };

  const handleDeleteMenuItem = async () => {
    if (!itemToDelete) return;
    try {
      setIsDeleting(true);
      await cafeService.deleteMenuItem(itemToDelete.id);
      showToast('success', `Item "${itemToDelete.itemName}" deleted successfully`);
      setItemToDelete(null);
      await loadMenu();
      window.dispatchEvent(new Event('cafe_data_updated'));
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to delete menu item');
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredMenuItems = useMemo(() => {
    if (!searchQuery.trim()) return menuItems;
    const q = searchQuery.toLowerCase();
    return menuItems.filter(
      (item) =>
        item.itemName?.toLowerCase().includes(q) ||
        item.categoryName?.toLowerCase().includes(q) ||
        item.description?.toLowerCase().includes(q) ||
        item.hsnCode?.toLowerCase().includes(q)
    );
  }, [menuItems, searchQuery]);

  const columns: CafeTableColumn<CafeMenuItem>[] = [
    {
      header: 'ITEM & DETAILS',
      accessor: 'itemName',
      sortable: true,
      render: (row: CafeMenuItem) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              position: 'relative',
              width: '44px',
              height: '44px',
              borderRadius: '8px',
              overflow: 'hidden',
              flexShrink: 0,
              background: '#F7F7F5',
              border: '1px solid #EEDFCF',
            }}
          >
            <CafeMenuItemThumb item={row} size="sm" />
            {/* Indian FSSAI Veg / Non-Veg Indicator Symbol */}
            <div
              style={{
                position: 'absolute',
                top: 3,
                left: 3,
                width: 14,
                height: 14,
                borderRadius: 2,
                backgroundColor: 'rgba(255, 255, 255, 0.95)',
                border: `1.5px solid ${row.vegetarian ? '#16A34A' : '#DC2626'}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 1px 2px rgba(0,0,0,0.12)',
              }}
              title={row.vegetarian ? 'Vegetarian' : 'Non-Vegetarian'}
            >
              <div
                style={{
                  width: 5,
                  height: 5,
                  borderRadius: '50%',
                  backgroundColor: row.vegetarian ? '#16A34A' : '#DC2626',
                }}
              />
            </div>
          </div>
          <div>
            <div style={{ fontWeight: 600, fontSize: '0.92rem', color: 'var(--text-primary, #332218)', lineHeight: 1.3 }}>
              {translateDbText(row.itemName, language)}
            </div>
            <div
              style={{
                fontSize: '0.78rem',
                color: 'var(--text-secondary, #7B6252)',
                maxWidth: '240px',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                marginTop: '2px',
              }}
              title={row.description}
            >
              {translateDbText(row.description, language) || 'No description provided'}
            </div>
          </div>
        </div>
      ),
    },
    {
      header: 'CATEGORY',
      sortable: true,
      sortKey: 'categoryName',
      render: (row: CafeMenuItem) => (
        <span style={{ fontSize: '0.88rem', color: 'var(--text-primary, #332218)', fontWeight: 500 }}>
          {translateDbText(row.categoryName, language)}
        </span>
      ),
    },
    {
      header: 'PRICE (₹)',
      sortable: true,
      sortKey: 'price',
      align: 'right',
      render: (row: CafeMenuItem) => (
        <span
          style={{
            fontWeight: 700,
            color: 'var(--text-primary, #332218)',
            fontSize: '0.95rem',
            fontVariantNumeric: 'tabular-nums',
            display: 'inline-block',
          }}
        >
          ₹{row.price.toFixed(2)}
        </span>
      ),
    },
    {
      header: 'GST / HSN',
      render: (row: CafeMenuItem) => {
        const hsn = row.hsnCode || '996331';
        const rate = row.taxRate !== undefined ? row.taxRate : 5;
        const pref = row.taxPreference || 'TAXABLE';
        const isExempt = pref === 'EXEMPT' || pref === 'NIL_RATED';
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '2px 8px',
                borderRadius: '6px',
                background: isExempt ? '#FAF0E4' : '#FAF0E4',
                color: isExempt ? '#7B6252' : '#C18553',
                border: isExempt ? '1px solid #EEDFCF' : '1px solid #E8CFB8',
                fontSize: '0.75rem',
                fontWeight: 600,
                width: 'fit-content',
              }}
            >
              <span>{isExempt ? pref : `${rate}% GST`}</span>
              {row.taxInclusive && <span style={{ fontSize: '0.70rem', opacity: 0.8 }}>(Inc)</span>}
            </span>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary, #7B6252)' }}>
              HSN: {hsn}
            </span>
          </div>
        );
      },
    },
    {
      header: 'VARIANTS & ADD-ONS',
      render: (row: CafeMenuItem) => {
        const custs = getItemCustomizations(row);
        if (custs && custs.length > 0) {
          const totalOptions = custs.reduce((acc, g) => acc + g.options.length, 0);
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
              <CafeBadge
                variant="gold"
                icon={<Sparkles size={12} />}
                pill={false}
              >
                {custs.length} Groups ({totalOptions} Opts)
              </CafeBadge>
              <div
                style={{
                  fontSize: '0.72rem',
                  color: 'var(--text-secondary, #7B6252)',
                  maxWidth: '180px',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
                title={custs.map((g) => g.name).join(', ')}
              >
                {custs.map((g) => g.name).slice(0, 2).join(', ')}
                {custs.length > 2 ? '...' : ''}
              </div>
            </div>
          );
        }
        return <span style={{ color: 'var(--text-muted, #9B9A97)', fontSize: '0.80rem' }}>Standard Item</span>;
      },
    },
    {
      header: 'PREP TIME',
      render: (row: CafeMenuItem) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.82rem', color: 'var(--text-secondary, #7B6252)' }}>
          <Clock size={13} color="var(--text-secondary, #7B6252)" />
          <span>{row.preparationTimeMins} mins</span>
        </div>
      ),
    },
    {
      header: 'STATUS',
      render: (row: CafeMenuItem) => (
        <CafeBadge
          variant={row.available ? 'success' : 'danger'}
          dot
        >
          {row.available ? 'Available' : 'Sold Out'}
        </CafeBadge>
      ),
    },
    {
      header: 'ACTIONS',
      render: (row: CafeMenuItem) => (
        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
          <button
            type="button"
            onClick={() => openEdit(row)}
            className="btn btn-sm btn-outline"
            aria-label={`Edit ${row.itemName}`}
            title="Edit Menu Item"
            style={{
              width: '32px',
              height: '32px',
              padding: 0,
              borderRadius: '6px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#FFFFFF',
              borderColor: 'var(--border-default, #EEDFCF)',
              color: 'var(--text-primary, #332218)',
            }}
          >
            <Edit3 size={14} />
          </button>
          <button
            type="button"
            onClick={() => handleToggleAvailability(row.id, row.available)}
            className="btn btn-sm btn-outline"
            aria-label={`Mark ${row.itemName} as ${row.available ? 'Out of Stock' : 'In Stock'}`}
            title={row.available ? 'Mark Out of Stock' : 'Mark Available in Stock'}
            style={{
              width: '32px',
              height: '32px',
              padding: 0,
              borderRadius: '6px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: row.available ? '#DC2626' : '#16A34A',
              borderColor: row.available ? '#FECACA' : '#BBF7D0',
              backgroundColor: row.available ? '#FEF2F2' : '#F0FDF4',
            }}
          >
            {row.available ? <EyeOff size={14} /> : <Eye size={14} />}
          </button>
          <button
            type="button"
            onClick={() => setItemToDelete(row)}
            className="btn btn-sm btn-outline"
            aria-label={`Delete ${row.itemName}`}
            title="Delete Menu Item"
            style={{
              width: '32px',
              height: '32px',
              padding: 0,
              borderRadius: '6px',
              color: '#DC2626',
              borderColor: '#FECACA',
              backgroundColor: '#FEF2F2',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="menu-management-container" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Backend Disconnected / Error Banner */}
      {!backendConnected && (
        <CafeAlertBanner
          variant="error"
          title="Backend Disconnected"
          message={backendError || 'Unable to communicate with the cafe backend service.'}
          onRetry={handleRefresh}
          isRetrying={isRefreshing}
          retryLabel="Retry Connection"
        />
      )}

      {/* Page Header */}
      <CafePageHeader
        title={dict.menu?.title || 'Cafe Menu & Catalog Management'}
        actions={
          <>
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="cafe-btn cafe-btn--icon"
              title={isRefreshing ? (dict.menu?.refreshing || 'Refreshing...') : (dict.menu?.refresh || 'Refresh')}
              aria-label="Refresh menu items"
            >
              <RefreshCw size={16} className={isRefreshing ? 'animate-spin' : ''} />
            </button>
            <button
              onClick={openCreate}
              className="cafe-btn cafe-btn--primary"
              aria-label="Add new menu item"
              style={{ height: '36px' }}
            >
              <Plus size={16} />
              <span>{dict.menu?.addMenuItem || 'Add Menu Item'}</span>
            </button>
          </>
        }
      />

      {/* Catalog Table */}
      <CafeTable<CafeMenuItem>
        className="menu-table-container"
        columns={columns}
        data={filteredMenuItems}
        minWidth="920px"
        pagination={{
          pageSize: 15,
          pageSizeOptions: [10, 15, 25, 50],
          showSummary: true,
          showPageSizeSelect: true,
        }}
        headerRight={
          <CafeSearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search recipe, variant, or dish..."
            maxWidth="320px"
          />
        }
        emptyState={{
          title: searchQuery ? 'No matching menu items found' : 'No menu items found in catalog',
          description: searchQuery
            ? 'Try adjusting your search terms or clearing the search bar.'
            : 'Click "Add Menu Item" above to add your first dish, recipe, or beverage.',
        }}
      />

      {/* Mobile-Matched Add / Edit Menu Item Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        maxWidth="540px"
        title={editingId !== null ? 'Edit Menu Item' : 'Add New Dish / Drink'}
      >
        <form onSubmit={handleSave} className="menu-mobile-modal-form">
          {/* Item Name */}
          <div className="menu-mobile-field">
            <label className="menu-mobile-label" htmlFor="menu-item-name">
              <span>Item Name *</span>
            </label>
            <div
              className={`menu-mobile-input-wrap ${
                touched.itemName && formErrors.itemName
                  ? 'is-error'
                  : itemForm.itemName.trim().length >= 2
                  ? 'is-valid'
                  : ''
              }`}
            >
              <Coffee size={16} color="#9B8270" />
              <input
                id="menu-item-name"
                type="text"
                className="menu-mobile-input"
                placeholder="e.g. Vanilla Caramel Latte"
                value={itemForm.itemName}
                onChange={(e) => {
                  const val = e.target.value;
                  setItemForm((prev) => ({ ...prev, itemName: val }));
                  if (touched.itemName) {
                    setFormErrors((prev) => ({ ...prev, itemName: validateItemForm({ ...itemForm, itemName: val }).itemName || '' }));
                  }
                }}
                onBlur={() => {
                  setTouched((prev) => ({ ...prev, itemName: true }));
                  const err = validateItemForm(itemForm).itemName;
                  setFormErrors((prev) => ({ ...prev, itemName: err || '' }));
                }}
              />
              {!formErrors.itemName && itemForm.itemName.trim().length >= 2 && (
                <Check size={16} color="#218653" />
              )}
            </div>
            {touched.itemName && formErrors.itemName && (
              <div className="menu-mobile-error-text">{formErrors.itemName}</div>
            )}
          </div>

          {/* Category Dropdown with Custom Option */}
          <div className="menu-mobile-field" ref={categoryDropdownRef}>
            <label className="menu-mobile-label">Category *</label>
            <div className="menu-mobile-dropdown">
              <button
                type="button"
                className={`menu-mobile-dropdown-trigger ${isCategoryDropdownOpen ? 'open' : ''}`}
                onClick={() => setIsCategoryDropdownOpen((prev) => !prev)}
                aria-expanded={isCategoryDropdownOpen}
                aria-haspopup="listbox"
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                  <Tag size={15} color="#9B8270" />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {isCustomCategory
                      ? itemForm.categoryName.trim()
                        ? `Custom: ${itemForm.categoryName}`
                        : 'Custom Category'
                      : itemForm.categoryName || 'Select category'}
                  </span>
                </span>
                <ChevronDown
                  size={16}
                  color="#7B6252"
                  style={{
                    flexShrink: 0,
                    transform: isCategoryDropdownOpen ? 'rotate(180deg)' : 'none',
                    transition: 'transform 0.15s ease',
                  }}
                />
              </button>

              {isCategoryDropdownOpen && (
                <div className="menu-mobile-dropdown-menu" role="listbox" aria-label="Select Category">
                  {categories.map((cat) => {
                    const isActive = !isCustomCategory && itemForm.categoryName === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        className={`menu-mobile-dropdown-option ${isActive ? 'active' : ''}`}
                        onClick={() => handleCategorySelect(cat)}
                      >
                        <span>{cat}</span>
                        {isActive && <Check size={15} color="#C18553" />}
                      </button>
                    );
                  })}
                  <div className="menu-mobile-dropdown-divider" />
                  <button
                    type="button"
                    className="menu-mobile-dropdown-custom-btn"
                    onClick={handleSelectCustomCategory}
                  >
                    <PlusCircle size={15} />
                    <span>+ Custom Category...</span>
                  </button>
                </div>
              )}
            </div>

            {isCustomCategory && (
              <div
                className={`menu-mobile-input-wrap ${
                  touched.categoryName && formErrors.categoryName
                    ? 'is-error'
                    : itemForm.categoryName.trim().length >= 2
                    ? 'is-valid'
                    : ''
                }`}
                style={{ marginTop: '4px' }}
              >
                <PlusCircle size={15} color="#C18553" />
                <input
                  type="text"
                  autoFocus
                  className="menu-mobile-input"
                  placeholder="Enter custom category (e.g. Mocktails, Combos)"
                  value={itemForm.categoryName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setItemForm((prev) => ({ ...prev, categoryName: val }));
                    if (touched.categoryName) {
                      setFormErrors((prev) => ({
                        ...prev,
                        categoryName: val.trim() ? '' : 'Category selection or name is required.',
                      }));
                    }
                  }}
                  onBlur={() => {
                    setTouched((prev) => ({ ...prev, categoryName: true }));
                    const err = validateItemForm(itemForm).categoryName;
                    setFormErrors((prev) => ({ ...prev, categoryName: err || '' }));
                  }}
                />
                {itemForm.categoryName.trim().length >= 2 && <Check size={15} color="#218653" />}
              </div>
            )}

            {touched.categoryName && formErrors.categoryName && (
              <div className="menu-mobile-error-text">{formErrors.categoryName}</div>
            )}
          </div>

          {/* Image URL & Optional File Upload */}
          <div className="menu-mobile-field">
            <label className="menu-mobile-label" htmlFor="menu-item-image">
              <span>Image URL (Optional)</span>
            </label>
            <div className="menu-mobile-image-row">
              <div
                className={`menu-mobile-input-wrap ${touched.image && formErrors.image ? 'is-error' : ''}`}
                style={{ flex: 1 }}
              >
                <ImageIcon size={16} color="#9B8270" />
                <input
                  id="menu-item-image"
                  type="text"
                  className="menu-mobile-input"
                  placeholder="https://example.com/dish.jpg or upload photo"
                  value={(itemForm.image || '').startsWith('data:') ? '' : (itemForm.image || '')}
                  onChange={(e) => {
                    const val = e.target.value;
                    setItemForm((prev) => ({ ...prev, image: val }));
                    if (formErrors.image) {
                      setFormErrors((prev) => ({ ...prev, image: '' }));
                    }
                  }}
                  onBlur={() => {
                    setTouched((prev) => ({ ...prev, image: true }));
                    const err = validateItemForm(itemForm).image;
                    setFormErrors((prev) => ({ ...prev, image: err || '' }));
                  }}
                />
              </div>
              <button
                type="button"
                className="menu-mobile-upload-btn"
                onClick={() => fileInputRef.current?.click()}
                title="Upload photo from computer"
              >
                <UploadCloud size={15} />
                <span>Upload</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleImageUpload}
              />
            </div>
            {touched.image && formErrors.image && (
              <div className="menu-mobile-error-text">{formErrors.image}</div>
            )}

            {(itemForm.image || '').trim().length > 5 && (
              <div className="menu-mobile-preview-card">
                <img
                  src={itemForm.image.trim()}
                  alt="Preview"
                  className="menu-mobile-preview-thumb"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.opacity = '0.35';
                  }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#332218' }}>Photo Preview</div>
                  <div
                    style={{
                      fontSize: '0.7rem',
                      color: '#7B6252',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {itemForm.image.startsWith('data:') ? 'Uploaded local photo' : itemForm.image.trim()}
                  </div>
                </div>
                <button
                  type="button"
                  className="menu-mobile-preview-clear"
                  onClick={() => {
                    setItemForm((prev) => ({ ...prev, image: '' }));
                    setFormErrors((prev) => ({ ...prev, image: '' }));
                  }}
                  aria-label="Clear image"
                >
                  <X size={14} />
                </button>
              </div>
            )}
          </div>

          {/* Row 1: Price & Tax Rate */}
          <div className="menu-mobile-grid-2">
            <div className="menu-mobile-field">
              <label className="menu-mobile-label" htmlFor="menu-item-price">
                <span>Price (₹) *</span>
              </label>
              <div
                className={`menu-mobile-input-wrap ${
                  touched.price && formErrors.price
                    ? 'is-error'
                    : Number(priceInput) > 0
                    ? 'is-valid'
                    : ''
                }`}
              >
                <IndianRupee size={15} color="#9B8270" />
                <input
                  id="menu-item-price"
                  type="number"
                  step="0.01"
                  min="0"
                  className="menu-mobile-input"
                  placeholder="e.g. 180"
                  value={priceInput}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPriceInput(val);
                    const num = val.trim() === '' ? NaN : Number(val);
                    setItemForm((prev) => ({ ...prev, price: isNaN(num) ? 0 : num }));
                    if (touched.price) {
                      setFormErrors((prev) => ({ ...prev, price: validateItemForm({ ...itemForm, price: num }).price || '' }));
                    }
                  }}
                  onBlur={() => {
                    setTouched((prev) => ({ ...prev, price: true }));
                    const num = priceInput.trim() === '' ? NaN : Number(priceInput);
                    const err = validateItemForm({ ...itemForm, price: num }).price;
                    setFormErrors((prev) => ({ ...prev, price: err || '' }));
                  }}
                />
              </div>
              {touched.price && formErrors.price && (
                <div className="menu-mobile-error-text">{formErrors.price}</div>
              )}
            </div>

            <div className="menu-mobile-field">
              <label className="menu-mobile-label" htmlFor="menu-item-tax">
                <span>Tax Rate (%)</span>
              </label>
              <div
                className={`menu-mobile-input-wrap ${touched.taxRate && formErrors.taxRate ? 'is-error' : ''}`}
              >
                <Percent size={15} color="#9B8270" />
                <input
                  id="menu-item-tax"
                  type="number"
                  step="0.5"
                  min="0"
                  max="40"
                  className="menu-mobile-input"
                  placeholder="5"
                  value={taxRateInput}
                  onChange={(e) => {
                    const val = e.target.value;
                    setTaxRateInput(val);
                    const num = val.trim() === '' ? 5 : Number(val);
                    setItemForm((prev) => ({ ...prev, taxRate: isNaN(num) ? 5 : num }));
                  }}
                  onBlur={() => {
                    setTouched((prev) => ({ ...prev, taxRate: true }));
                    const num = taxRateInput.trim() === '' ? 5 : Number(taxRateInput);
                    const err = validateItemForm({ ...itemForm, taxRate: num }).taxRate;
                    setFormErrors((prev) => ({ ...prev, taxRate: err || '' }));
                  }}
                />
              </div>
              {touched.taxRate && formErrors.taxRate && (
                <div className="menu-mobile-error-text">{formErrors.taxRate}</div>
              )}
            </div>
          </div>

          {/* Row 2: HSN Code & Prep Time */}
          <div className="menu-mobile-grid-2">
            <div className="menu-mobile-field">
              <label className="menu-mobile-label" htmlFor="menu-item-hsn">
                <span>HSN Code</span>
              </label>
              <div
                className={`menu-mobile-input-wrap ${touched.hsnCode && formErrors.hsnCode ? 'is-error' : ''}`}
              >
                <Hash size={15} color="#9B8270" />
                <input
                  id="menu-item-hsn"
                  type="text"
                  maxLength={8}
                  className="menu-mobile-input"
                  placeholder="996331"
                  value={itemForm.hsnCode || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setItemForm((prev) => ({ ...prev, hsnCode: val }));
                    if (touched.hsnCode) {
                      setFormErrors((prev) => ({ ...prev, hsnCode: validateItemForm({ ...itemForm, hsnCode: val }).hsnCode || '' }));
                    }
                  }}
                  onBlur={() => {
                    setTouched((prev) => ({ ...prev, hsnCode: true }));
                    const err = validateItemForm(itemForm).hsnCode;
                    setFormErrors((prev) => ({ ...prev, hsnCode: err || '' }));
                  }}
                />
              </div>
              {touched.hsnCode && formErrors.hsnCode && (
                <div className="menu-mobile-error-text">{formErrors.hsnCode}</div>
              )}
            </div>

            <div className="menu-mobile-field">
              <label className="menu-mobile-label" htmlFor="menu-item-prep">
                <span>Prep Time (mins)</span>
              </label>
              <div
                className={`menu-mobile-input-wrap ${
                  touched.preparationTimeMins && formErrors.preparationTimeMins ? 'is-error' : ''
                }`}
              >
                <Clock size={15} color="#9B8270" />
                <input
                  id="menu-item-prep"
                  type="number"
                  min="0"
                  max="180"
                  className="menu-mobile-input"
                  placeholder="5"
                  value={prepTimeInput}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPrepTimeInput(val);
                    const num = val.trim() === '' ? 0 : Number(val);
                    setItemForm((prev) => ({ ...prev, preparationTimeMins: isNaN(num) ? 0 : num }));
                  }}
                  onBlur={() => {
                    setTouched((prev) => ({ ...prev, preparationTimeMins: true }));
                    const num = prepTimeInput.trim() === '' ? 5 : Number(prepTimeInput);
                    const err = validateItemForm({ ...itemForm, preparationTimeMins: num }).preparationTimeMins;
                    setFormErrors((prev) => ({ ...prev, preparationTimeMins: err || '' }));
                  }}
                />
              </div>
              {touched.preparationTimeMins && formErrors.preparationTimeMins && (
                <div className="menu-mobile-error-text">{formErrors.preparationTimeMins}</div>
              )}
            </div>
          </div>

          {/* Vegetarian Toggle Card */}
          <div className="menu-mobile-toggle-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1 }}>
              <span
                style={{
                  width: '16px',
                  height: '16px',
                  borderRadius: '4px',
                  border: `1.5px solid ${itemForm.vegetarian ? '#218653' : '#C0483A'}`,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: '#FFFFFF',
                  flexShrink: 0,
                }}
              >
                <span
                  style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    background: itemForm.vegetarian ? '#218653' : '#C0483A',
                  }}
                />
              </span>
              <div>
                <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#332218' }}>Vegetarian Item</div>
                <div style={{ fontSize: '0.74rem', color: '#7B6252' }}>Green marker for veg, red for non-veg</div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={itemForm.vegetarian}
              aria-label="Toggle Vegetarian Item"
              className={`menu-mobile-switch veg ${itemForm.vegetarian ? 'checked' : ''}`}
              onClick={() => setItemForm((prev) => ({ ...prev, vegetarian: !prev.vegetarian }))}
            >
              <span className="menu-mobile-switch-thumb" />
            </button>
          </div>

          {/* Item Customizations Toggle Card */}
          <div className="menu-mobile-toggle-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1 }}>
              <SlidersHorizontal size={18} color="#C18553" />
              <div>
                <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#332218' }}>Item Customizations</div>
                <div style={{ fontSize: '0.74rem', color: '#7B6252' }}>
                  Configure modifiers, sizes, milk types, or add-ons
                </div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={hasCustomizations}
              aria-label="Toggle Item Customizations"
              className={`menu-mobile-switch custom ${hasCustomizations ? 'checked' : ''}`}
              onClick={() => handleToggleCustomizations(!hasCustomizations)}
            >
              <span className="menu-mobile-switch-thumb" />
            </button>
          </div>

          {/* Inline Collapsible Customization Box */}
          {hasCustomizations && (
            <div className="menu-mobile-customization-box">
              <div className="menu-mobile-cust-header">
                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#332218' }}>
                  Modifier Groups ({customizationGroups.length})
                </span>
                <button
                  type="button"
                  className="menu-mobile-preset-pill"
                  onClick={handleLoadCategoryPresets}
                >
                  <RotateCcw size={12} />
                  <span>Load Presets</span>
                </button>
              </div>

              {customizationGroups.length === 0 ? (
                <div
                  style={{
                    background: '#FFFFFF',
                    borderRadius: '10px',
                    padding: '16px',
                    textAlign: 'center',
                    border: '1px dashed #EEDFCF',
                  }}
                >
                  <div style={{ fontSize: '0.8rem', color: '#7B6252', marginBottom: '8px' }}>
                    No modifier groups added yet.
                  </div>
                  <button
                    type="button"
                    onClick={handleLoadCategoryPresets}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '8px',
                      border: 'none',
                      background: '#C18553',
                      color: '#FFFFFF',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Load standard {itemForm.categoryName} presets
                  </button>
                </div>
              ) : (
                customizationGroups.map((group) => (
                  <div key={group.id} className="menu-mobile-group-card">
                    <div className="menu-mobile-group-header">
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <input
                          type="text"
                          className="menu-mobile-group-title-input"
                          value={group.name}
                          onChange={(e) => handleUpdateGroupName(group.id, e.target.value)}
                          placeholder="Group title..."
                          aria-label={`Group title for ${group.name}`}
                        />
                        <button
                          type="button"
                          className="menu-mobile-type-badge"
                          onClick={() => handleToggleGroupType(group.id)}
                        >
                          <RefreshCw size={11} />
                          <span>
                            {group.type === 'single' ? 'Single Choice (Radio)' : 'Multiple Choices (Checkbox)'}
                          </span>
                        </button>
                      </div>
                      <button
                        type="button"
                        className="menu-mobile-trash-btn"
                        onClick={() => handleRemoveGroup(group.id)}
                        aria-label={`Remove group ${group.name}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>

                    {group.options.length > 0 && (
                      <div className="menu-mobile-chips-wrap">
                        {group.options.map((opt) => (
                          <div key={opt.id} className="menu-mobile-option-chip">
                            <span style={{ fontWeight: 600, color: '#332218' }}>{opt.name}</span>
                            <span style={{ fontWeight: 700, color: '#C18553' }}>
                              {opt.price > 0 ? `+₹${opt.price}` : 'Free'}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveOption(group.id, opt.id)}
                              aria-label={`Remove option ${opt.name}`}
                              style={{
                                border: 'none',
                                background: 'transparent',
                                padding: '0 2px',
                                display: 'inline-flex',
                                alignItems: 'center',
                                cursor: 'pointer',
                                color: '#7B6252',
                              }}
                            >
                              <X size={12} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="menu-mobile-add-opt-row">
                      <input
                        type="text"
                        className="menu-mobile-opt-input"
                        style={{ flex: 2, minWidth: 0 }}
                        placeholder="Option (e.g. Oat Milk)"
                        value={newOptionInputs[group.id]?.name || ''}
                        onChange={(e) => handleOptionInputChange(group.id, 'name', e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddOption(group.id);
                          }
                        }}
                      />
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        className="menu-mobile-opt-input"
                        style={{ flex: 1, maxWidth: '88px' }}
                        placeholder="+₹ price"
                        value={newOptionInputs[group.id]?.price || ''}
                        onChange={(e) => handleOptionInputChange(group.id, 'price', e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddOption(group.id);
                          }
                        }}
                      />
                      <button
                        type="button"
                        className="menu-mobile-btn-add-opt"
                        onClick={() => handleAddOption(group.id)}
                      >
                        + Add
                      </button>
                    </div>
                  </div>
                ))
              )}

              {addingGroup ? (
                <div className="menu-mobile-new-group-card">
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#332218' }}>New Modifier Group</div>
                  <input
                    type="text"
                    className="menu-mobile-opt-input"
                    placeholder="Group Title (e.g. Size, Crust, Extras)"
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleConfirmAddGroup();
                      }
                    }}
                  />
                  <div className="menu-mobile-type-pills">
                    <button
                      type="button"
                      className={`menu-mobile-type-pill ${newGroupType === 'single' ? 'active' : ''}`}
                      onClick={() => setNewGroupType('single')}
                    >
                      Single Choice
                    </button>
                    <button
                      type="button"
                      className={`menu-mobile-type-pill ${newGroupType === 'multiple' ? 'active' : ''}`}
                      onClick={() => setNewGroupType('multiple')}
                    >
                      Multiple Choices
                    </button>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => setAddingGroup(false)}
                      style={{
                        padding: '7px 12px',
                        borderRadius: '8px',
                        border: 'none',
                        background: '#FAF0E4',
                        color: '#7B6252',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmAddGroup}
                      style={{
                        padding: '7px 14px',
                        borderRadius: '8px',
                        border: 'none',
                        background: '#C18553',
                        color: '#FFFFFF',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Save Group
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  className="menu-mobile-btn-open-group"
                  onClick={() => setAddingGroup(true)}
                >
                  <PlusCircle size={15} />
                  <span>Add Custom Modifier Group</span>
                </button>
              )}
            </div>
          )}

          {/* Description */}
          <div className="menu-mobile-field">
            <label className="menu-mobile-label" htmlFor="menu-item-desc">
              <span>Description (Optional)</span>
            </label>
            <textarea
              id="menu-item-desc"
              className="menu-mobile-textarea"
              rows={3}
              placeholder="Ingredients, flavors, allergen information..."
              value={itemForm.description}
              onChange={(e) => setItemForm((prev) => ({ ...prev, description: e.target.value }))}
            />
          </div>

          {/* Footer Buttons */}
          <div className="menu-mobile-modal-footer">
            <button
              type="button"
              className="menu-mobile-btn-cancel"
              onClick={() => setIsModalOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="menu-mobile-btn-save">
              {editingId !== null ? 'Save Changes' : 'Add to Menu'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(itemToDelete)}
        onClose={() => !isDeleting && setItemToDelete(null)}
        title="Delete Menu Item"
        maxWidth="460px"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '50%',
                backgroundColor: '#FEE2E2',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#DC2626',
                flexShrink: 0,
              }}
            >
              <Trash2 size={20} />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.98rem', color: '#1E293B' }}>
                Delete "{itemToDelete?.itemName}"?
              </div>
              <div style={{ fontSize: '0.82rem', color: '#64748B', marginTop: '2px' }}>
                Are you sure you want to permanently remove this dish from the menu catalog? This action cannot be undone.
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '10px',
              paddingTop: '12px',
              borderTop: '1px solid #E2E8F0',
            }}
          >
            <button
              type="button"
              disabled={isDeleting}
              onClick={() => setItemToDelete(null)}
              className="btn btn-secondary"
              style={{ fontSize: '0.84rem' }}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isDeleting}
              onClick={handleDeleteMenuItem}
              className="btn btn-danger"
              style={{
                fontSize: '0.84rem',
                fontWeight: 700,
                backgroundColor: '#DC2626',
                color: '#FFFFFF',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              {isDeleting ? <RefreshCw size={14} className="animate-spin" /> : <Trash2 size={14} />}
              <span>{isDeleting ? 'Deleting...' : 'Delete Item'}</span>
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default CafeMenuManagement;
