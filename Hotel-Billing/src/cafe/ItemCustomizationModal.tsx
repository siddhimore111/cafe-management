import React, { useState, useMemo } from 'react';
import { CafeMenuItem } from '../types';
import { getItemCustomizations, SelectedCustomization, CustomizationGroup, CustomizationOption } from './customizationConfig';
import { Modal } from '../common/Modal';
import { Plus, Minus, Check, Sparkles, AlertCircle, Coffee } from 'lucide-react';
import './ItemCustomizationModal.css';

export interface ItemCustomizationModalProps {
  item: CafeMenuItem;
  isOpen: boolean;
  onClose: () => void;
  onAddToCart: (data: {
    item: CafeMenuItem;
    quantity: number;
    unitPriceWithCustomizations: number;
    customizations: SelectedCustomization[];
    notes?: string;
  }) => void;
}

export const ItemCustomizationModal: React.FC<ItemCustomizationModalProps> = ({
  item,
  isOpen,
  onClose,
  onAddToCart,
}) => {
  const groups: CustomizationGroup[] = useMemo(() => {
    return getItemCustomizations(item);
  }, [item]);

  // Track selection as a map groupId -> Set of optionIds or single optionId
  const [selections, setSelections] = useState<Record<string, string[]>>(() => {
    const initial: Record<string, string[]> = {};
    groups.forEach((g) => {
      // Default pick the first 0-cost option if single select
      if (g.type === 'single') {
        const freeOpt = g.options.find((o) => o.price === 0) || g.options[0];
        if (freeOpt) {
          initial[g.id] = [freeOpt.id];
        }
      } else {
        initial[g.id] = [];
      }
    });
    return initial;
  });

  const [quantity, setQuantity] = useState<number>(1);
  const [itemNotes, setItemNotes] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const toggleOption = (group: CustomizationGroup, option: CustomizationOption) => {
    setValidationError(null);
    setSelections((prev) => {
      const current = prev[group.id] || [];
      if (group.type === 'single') {
        return { ...prev, [group.id]: [option.id] };
      } else {
        const exists = current.includes(option.id);
        const updated = exists ? current.filter((id) => id !== option.id) : [...current, option.id];
        return { ...prev, [group.id]: updated };
      }
    });
  };

  // Convert selections to SelectedCustomization array
  const selectedCustomizationList: SelectedCustomization[] = useMemo(() => {
    const list: SelectedCustomization[] = [];
    groups.forEach((group) => {
      const selectedOptionIds = selections[group.id] || [];
      group.options.forEach((opt) => {
        if (selectedOptionIds.includes(opt.id)) {
          list.push({
            groupId: group.id,
            groupName: group.name,
            optionId: opt.id,
            optionName: opt.name,
            price: opt.price,
          });
        }
      });
    });
    return list;
  }, [groups, selections]);

  // Unit price with customizations added
  const unitPriceWithCustomizations = useMemo(() => {
    const customizationExtra = selectedCustomizationList.reduce((acc, curr) => acc + curr.price, 0);
    return item.price + customizationExtra;
  }, [item.price, selectedCustomizationList]);

  const totalItemAmount = unitPriceWithCustomizations * quantity;

  const handleAdd = () => {
    // Validate required customization groups
    for (const group of groups) {
      if (group.required) {
        const chosen = selections[group.id] || [];
        if (chosen.length === 0) {
          setValidationError(`Please select an option for "${group.name}".`);
          return;
        }
      }
    }
    setValidationError(null);

    onAddToCart({
      item,
      quantity,
      unitPriceWithCustomizations,
      customizations: selectedCustomizationList,
      notes: itemNotes.trim() || undefined,
    });
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Customize ${item.itemName}`}
      maxWidth="620px"
      footer={
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: '1rem' }}>
          {/* Quantity Controls */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              background: '#F1F5F9',
              borderRadius: '12px',
              padding: '4px',
              border: '1px solid #E2E8F0',
            }}
          >
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              disabled={quantity <= 1}
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                border: 'none',
                background: quantity <= 1 ? 'transparent' : '#FFFFFF',
                color: quantity <= 1 ? '#94A3B8' : '#0F172A',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: quantity <= 1 ? 'not-allowed' : 'pointer',
                boxShadow: quantity <= 1 ? 'none' : '0 1px 3px rgba(0,0,0,0.08)',
                transition: 'all 0.15s ease',
              }}
            >
              <Minus size={15} />
            </button>
            <span
              style={{
                minWidth: '36px',
                textAlign: 'center',
                fontWeight: 700,
                fontSize: '0.95rem',
                color: '#0F172A',
              }}
            >
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => q + 1)}
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                border: 'none',
                background: '#FFFFFF',
                color: '#0F172A',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
                transition: 'all 0.15s ease',
              }}
            >
              <Plus size={15} />
            </button>
          </div>

          {/* Add to Cart CTA */}
          <button
            type="button"
            onClick={handleAdd}
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              background: 'var(--primary, #3366CC)',
              color: '#FAF9F7',
              border: '1px solid rgba(212, 175, 55, 0.35)',
              padding: '12px 20px',
              borderRadius: '12px',
              fontWeight: 700,
              fontSize: '0.95rem',
              cursor: 'pointer',
              boxShadow: '0 4px 14px rgba(9, 51, 29, 0.25)',
              transition: 'transform 0.15s ease, box-shadow 0.15s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-1px)')}
            onMouseLeave={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
          >
            <span>Add to Order</span>
            <span
              style={{
                background: 'rgba(255, 255, 255, 0.22)',
                padding: '2px 8px',
                borderRadius: '999px',
                fontSize: '0.88rem',
              }}
            >
              ₹{totalItemAmount.toFixed(2)}
            </span>
          </button>
        </div>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', paddingBottom: '0.5rem' }}>
        {validationError && (
          <div
            style={{
              backgroundColor: '#FEF2F2',
              border: '1.5px solid #FECACA',
              color: '#DC2626',
              padding: '10px 14px',
              borderRadius: '10px',
              fontSize: '0.84rem',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <AlertCircle size={16} />
            <span>{validationError}</span>
          </div>
        )}
        {/* Item Header summary */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: '#FAF9F7',
            padding: '12px 16px',
            borderRadius: '14px',
            border: '1px solid #E8E5DF',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                background: 'var(--primary, #3366CC)',
                color: '#FAF9F7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Coffee size={18} color="#D4AF37" />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary, #37352F)' }}>{item.itemName}</div>
              <div style={{ fontSize: '0.78rem', color: '#64748B' }}>
                Base Price: ₹{item.price.toFixed(2)} • {item.categoryName}
              </div>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 600, textTransform: 'uppercase' }}>
              Unit Total
            </div>
            <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--primary, #3366CC)' }}>
              ₹{unitPriceWithCustomizations.toFixed(2)}
            </div>
          </div>
        </div>

        {/* Customization Options */}
        {groups.length === 0 ? (
          <div
            style={{
              padding: '1.5rem',
              textAlign: 'center',
              color: '#64748B',
              fontSize: '0.9rem',
              background: '#F8FAFC',
              borderRadius: '12px',
              border: '1px dashed #CBD5E1',
            }}
          >
            No specific modifiers configured for this item. You can add special instructions below.
          </div>
        ) : (
          groups.map((group) => {
            const currentSelected = selections[group.id] || [];
            return (
              <div
                key={group.id}
                style={{
                  background: '#FFFFFF',
                  borderRadius: '14px',
                  border: '1px solid #E2E8F0',
                  padding: '14px',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '10px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.9rem', color: '#1E293B' }}>{group.name}</span>
                    {group.required && (
                      <span
                        style={{
                          fontSize: '0.68rem',
                          background: '#FEE2E2',
                          color: '#DC2626',
                          fontWeight: 700,
                          padding: '1px 6px',
                          borderRadius: '6px',
                        }}
                      >
                        Required
                      </span>
                    )}
                  </div>
                  <span style={{ fontSize: '0.75rem', color: '#64748B' }}>
                    {group.type === 'single' ? 'Select 1' : 'Choose multiple'}
                  </span>
                </div>

                {/* Option Pills/Buttons */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '8px' }}>
                  {group.options.map((opt) => {
                    const isSelected = currentSelected.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => toggleOption(group, opt)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '10px 12px',
                          borderRadius: '10px',
                          border: isSelected ? '1.5px solid var(--primary, #3366CC)' : '1px solid var(--border-default, #E9E9E7)',
                          background: isSelected ? '#EBF7EE' : '#FAF9F7',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          textAlign: 'left',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden' }}>
                          <div
                            style={{
                              width: '18px',
                              height: '18px',
                              borderRadius: group.type === 'single' ? '50%' : '5px',
                              border: isSelected ? '2px solid var(--primary, #3366CC)' : '1.5px solid var(--border-default, #E9E9E7)',
                              background: isSelected ? 'var(--primary, #3366CC)' : '#FFFFFF',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            {isSelected && <Check size={11} color="#FFFFFF" strokeWidth={3} />}
                          </div>
                          <span
                            style={{
                              fontSize: '0.82rem',
                              fontWeight: isSelected ? 700 : 500,
                              color: isSelected ? '#9A3412' : '#334155',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {opt.name}
                          </span>
                        </div>
                        {opt.price > 0 ? (
                          <span
                            style={{
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              color: isSelected ? '#EA580C' : '#64748B',
                              marginLeft: '4px',
                              flexShrink: 0,
                            }}
                          >
                            +₹{opt.price}
                          </span>
                        ) : (
                          <span
                            style={{
                              fontSize: '0.7rem',
                              color: '#94A3B8',
                              marginLeft: '4px',
                              flexShrink: 0,
                            }}
                          >
                            Free
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}

        {/* Special Instructions Note */}
        <div
          style={{
            background: '#F8FAFC',
            borderRadius: '14px',
            border: '1px solid #E2E8F0',
            padding: '14px',
          }}
        >
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.84rem',
              fontWeight: 700,
              color: '#334155',
              marginBottom: '6px',
            }}
          >
            <Sparkles size={14} color="#C59B27" />
            Kitchen / Barista Special Request
          </label>
          <textarea
            rows={2}
            value={itemNotes}
            onChange={(e) => setItemNotes(e.target.value)}
            placeholder="e.g. Extra hot, soy milk on side, less sweet..."
            style={{
              width: '100%',
              borderRadius: '10px',
              border: '1px solid #CBD5E1',
              padding: '8px 12px',
              fontSize: '0.84rem',
              color: '#1E293B',
              resize: 'none',
              outline: 'none',
              boxSizing: 'border-box',
              fontFamily: 'inherit',
            }}
          />
        </div>
      </div>
    </Modal>
  );
};

export default ItemCustomizationModal;
