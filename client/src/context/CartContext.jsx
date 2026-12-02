// NexORA — Cart Context
// Manages client-side cart state and syncs with backend.
// Full cart logic implemented in Phase 4.

/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useReducer, useEffect, useCallback, useState, useRef } from 'react';
import { cartService } from '@services/cartService';
import { productService } from '@services/productService';
import { useAuth } from './AuthContext';

// ── Initial state ─────────────────────────────────────────────────────────
const initialState = {
  items: [],
  totalPrice: 0,
  itemCount: 0,
  isLoading: false,
  error: null,
};

// ── Reducer ───────────────────────────────────────────────────────────────
const cartReducer = (state, action) => {
  switch (action.type) {
    case 'CART_LOADING':
      return { ...state, isLoading: true, error: null };
    case 'SET_CART':
      const flatItems = (action.payload.items || []).map(item => {
        if (item.product && typeof item.product === 'object' && item.product._id) {
          const selectedVariant = item.product.variants?.find(variant =>
            (variant.size || '') === (item.size || '')
            && (variant.color || '') === (item.color || ''),
          );
          return {
            ...item,
            _id: item.product._id, // Set the item ID to the product ID for easy update/remove
            cartItemId: item._id, // keep original cart item ID if needed
            name: item.product.name,
            brand: item.product.brand,
            images: item.product.images,
            primaryImage: item.product.primaryImage,
            galleryImages: item.product.galleryImages,
            thumbnail: item.product.thumbnail,
            slug: item.product.slug,
            image: item.image || item.product.primaryImage?.url || item.product.images?.[0]?.url || item.product.image || '',
            price: item.price ?? (item.product.discountPrice !== null && item.product.discountPrice !== undefined ? item.product.discountPrice : item.product.price),
            originalPrice: item.product.price,
            stock: selectedVariant?.stock ?? item.product.stock,
            variants: item.product.variants,
            isActive: item.product.isActive,
            size: item.size || '',
            color: item.color || '',
            sku: item.sku || '',
            fitType: item.fitType || '',
            recommendedSize: item.recommendedSize || '',
            confidence: item.confidence || 0,
            fitWarning: item.fitWarning || '',
          };
        }
        return item; // fallback
      });
      return {
        ...state,
        items: flatItems,
        totalPrice: action.payload.totalPrice || 0,
        itemCount: action.payload.itemCount || 0,
        isLoading: false,
        error: null,
      };
    case 'CART_ERROR':
      return { ...state, isLoading: false, error: action.payload };
    case 'CLEAR_CART':
      return { ...initialState };
    default:
      return state;
  }
};

// ── Context ───────────────────────────────────────────────────────────────
const CartContext = createContext(null);

// ── Provider ──────────────────────────────────────────────────────────────
export const CartProvider = ({ children }) => {
  const [state, dispatch] = useReducer(cartReducer, initialState);
  const { isAuthenticated, isLoading: authLoading, user } = useAuth();
  const owner = user?._id || 'guest';
  const [loadedOwner, setLoadedOwner] = useState(null);
  const syncVersion = useRef(null);

  const saveLocalCart = (items) => {
    // Repair missing prices for existing broken local items
    const repairedItems = items.map(i => ({
      ...i,
      price: i.price ?? i.originalPrice ?? 0
    }));

    localStorage.setItem('nexora_cart', JSON.stringify(repairedItems));
    let totalPrice = 0;
    let itemCount = 0;
    repairedItems.forEach(i => {
      totalPrice += i.price * i.quantity;
      itemCount += i.quantity;
    });
    dispatch({ type: 'SET_CART', payload: { items: repairedItems, totalPrice, itemCount } });
  };

  const getLocalCartItems = () => {
    try {
      const stored = localStorage.getItem('nexora_cart');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  };

  useEffect(() => {
    if (authLoading) return;
    if (isAuthenticated) {
      fetchCart();
    } else {
      const localItems = getLocalCartItems();
      saveLocalCart(localItems);
      setLoadedOwner(owner);
    }
    return () => { syncVersion.current = Symbol('expired'); };
  // Reload only when session hydration or the owner changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, isAuthenticated, owner]);

  const fetchCart = useCallback(async () => {
    const version = Symbol('cart request');
    syncVersion.current = version;
    dispatch({ type: 'CART_LOADING' });
    try {
      const { data } = await cartService.getCart();
      if (version !== syncVersion.current) return;
      dispatch({ type: 'SET_CART', payload: data.data || {} });
    } catch (error) {
      if (version !== syncVersion.current) return;
      dispatch({ type: 'CART_ERROR', payload: error.message });
    } finally {
      if (version === syncVersion.current) setLoadedOwner(owner);
    }
  }, [owner]);

  const addToCart = useCallback(async (productOrId, quantity = 1, size = '', color = '') => {
    dispatch({ type: 'CART_LOADING' });
    
    const productId = typeof productOrId === 'string' ? productOrId : productOrId._id;
    
    if (isAuthenticated) {
      try {
        const { data } = await cartService.addItem(productId, quantity, size, color);
        dispatch({ type: 'SET_CART', payload: data.data });
        return { success: true };
      } catch (error) {
        dispatch({ type: 'CART_ERROR', payload: error.message });
        return { success: false, message: error.message };
      }
    } else {
      // Guest logic
      try {
        let productData = typeof productOrId === 'object' ? productOrId : null;
        if (!productData || productData.isActive == null || productData.stock == null) {
          // Fallback fetch if only ID provided
          const { data: resData } = await productService.getById(productId);
          productData = resData.data;
        }
        
        if (!productData) throw new Error('Product not found');
        if (!productData.isActive) throw new Error(`The ${productData.name} is currently inactive and cannot be added to cart.`);
        
        let availableStock = productData.stock;
        if (productData.variants && productData.variants.length > 0) {
          if (!size) throw new Error(`Please select a size for ${productData.name}.`);
          const variant = productData.variants.find(v =>
            v.size === size && (color ? v.color === color : true),
          );
          if (!variant) {
            throw new Error(color
              ? `Selected size ${size} with color ${color} is invalid.`
              : `Selected size ${size} is invalid.`);
          }
          availableStock = variant.stock;
        }

        if (availableStock === 0) throw new Error(`The ${productData.name}${size ? ` (Size: ${size})` : ''} is currently out of stock.`);
        if (availableStock < quantity) throw new Error(`Insufficient stock. Only ${availableStock} available.`);
        
        const localItems = getLocalCartItems();
        const existing = localItems.find(i => (i._id === productId || i.product === productId) && (i.size || '') === size && (i.color || '') === color);
        
        if (existing) {
          if (existing.quantity + quantity > availableStock) {
            throw new Error(`Cannot add ${quantity} more. Only ${availableStock - existing.quantity} available.`);
          }
          existing.quantity += quantity;
        } else {
          localItems.push({
            _id: productId,
            product: productId,
            name: productData.name,
            brand: productData.brand,
            slug: productData.slug,
            image: productData.primaryImage?.url || productData.images?.[0]?.url || productData.image || '',
            price: (productData.discountPrice !== null && productData.discountPrice !== undefined) ? productData.discountPrice : productData.price,
            originalPrice: productData.price,
            stock: productData.stock,
            variants: productData.variants,
            isActive: productData.isActive,
            quantity: quantity,
            size: size,
            color: color,
            fitType: productData.fitType || '',
            recommendedSize: productData.fitRecommendation?.recommendedSize || '',
            confidence: productData.fitRecommendation?.confidence || 0,
            fitWarning: productData.fitRecommendation?.fitWarnings?.[0] || '',
          });
        }
        
        saveLocalCart(localItems);
        return { success: true };
      } catch (error) {
        dispatch({ type: 'CART_ERROR', payload: error.message });
        return { success: false, message: error.message };
      }
    }
  }, [isAuthenticated]);

  const updateItem = useCallback(async (productId, quantity, size = '', color = '') => {
    dispatch({ type: 'CART_LOADING' });
    if (isAuthenticated) {
      try {
        const { data } = await cartService.updateItem(productId, quantity, size, color);
        dispatch({ type: 'SET_CART', payload: data.data });
        return { success: true };
      } catch (error) {
        dispatch({ type: 'CART_ERROR', payload: error.message });
        return { success: false, message: error.message };
      }
    } else {
      try {
        const localItems = getLocalCartItems();
        const existing = localItems.find(i =>
          (i._id === productId || i.product === productId)
          && (i.size || '') === size
          && (i.color || '') === color,
        );
        if (existing) {
          let availableStock = existing.stock;
          if (existing.variants && existing.variants.length > 0) {
            const variant = existing.variants.find(v =>
              v.size === size && (color ? v.color === color : true),
            );
            if (variant) availableStock = variant.stock;
          }
          if (quantity > availableStock) {
            throw new Error(`Cannot update quantity. Only ${availableStock} left in stock.`);
          }
          existing.quantity = quantity;
        }
        saveLocalCart(localItems);
        return { success: true };
      } catch (error) {
        dispatch({ type: 'CART_ERROR', payload: error.message });
        return { success: false, message: error.message };
      }
    }
  }, [isAuthenticated]);

  const removeItem = useCallback(async (productId, size = '', color = '', cartItemId = '') => {
    dispatch({ type: 'CART_LOADING' });
    if (isAuthenticated) {
      try {
        const { data } = await cartService.removeItem(productId, size, color, cartItemId);
        dispatch({ type: 'SET_CART', payload: data.data });
        return { success: true };
      } catch (error) {
        dispatch({ type: 'CART_ERROR', payload: error.message });
        return { success: false, message: error.message };
      }
    } else {
      try {
        let localItems = getLocalCartItems();
        localItems = localItems.filter(i => {
          const sameProduct = i._id === productId || i.product === productId;
          const sameCartItem = cartItemId ? i.cartItemId === cartItemId : true;
          const sameVariant = (i.size || '') === size && (i.color || '') === color;
          return !(sameProduct && sameCartItem && sameVariant);
        });
        saveLocalCart(localItems);
        return { success: true };
      } catch {
        return { success: false };
      }
    }
  }, [isAuthenticated]);

  const clearCart = useCallback(async () => {
    dispatch({ type: 'CART_LOADING' });
    try {
      if (isAuthenticated) {
        await cartService.clearCart();
      }
      localStorage.removeItem('nexora_cart');
      dispatch({ type: 'CLEAR_CART' });
      return { success: true };
    } catch (error) {
      dispatch({ type: 'CART_ERROR', payload: error.message });
      return { success: false, message: error.message };
    }
  }, [isAuthenticated]);

  const value = {
    ...state,
    hydrating: authLoading || loadedOwner !== owner,
    transferSavedItem: isAuthenticated ? async (sourceId, destination, variantId) => {
      try {
        await cartService.transfer(sourceId, destination, variantId);
        await fetchCart();
        return { success: true };
      } catch (error) {
        return { success: false, message: error.response?.data?.message || error.message };
      }
    } : null,
    fetchCart,
    addToCart,
    updateItem,
    removeItem,
    clearCart,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

// ── Hook ──────────────────────────────────────────────────────────────────
export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

export default CartContext;
