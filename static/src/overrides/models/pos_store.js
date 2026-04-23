import { _t } from "@web/core/l10n/translation";
import { SelectionPopup } from "@point_of_sale/app/utils/input_popups/selection_popup";
import {
  ask,
  makeAwaitable,
} from "@point_of_sale/app/store/make_awaitable_dialog";
import { patch } from "@web/core/utils/patch";
import { PosStore } from "@point_of_sale/app/store/pos_store";
import {
  ConfirmationDialog,
  AlertDialog,
} from "@web/core/confirmation_dialog/confirmation_dialog";

patch(PosStore.prototype, {
  async onClickSaleOrder(clickedOrderId) {
    const sale_order = await this._getSaleOrder(clickedOrderId);
    const option_list = this.getSaleOrderActions();
    if (["draft", "sent"].includes(sale_order.state)) {
      option_list.push({
        id: "0",
        label: _t("Confirm Order"),
        item: "confirmOrder",
      });
    }
    if (sale_order.state !== "cancel") {
      option_list.push({
        id: "1",
        label: _t("Cancel Order"),
        item: "cancelOrder",
      });
    }
    if (!option_list.length) {
      await super.onClickSaleOrder(...arguments);
    } else {
      option_list.push({
        id: "2",
        label: _t("More Options"),
        item: "moreOptions",
      });
      const selectedOption = await makeAwaitable(this.dialog, SelectionPopup, {
        title: _t("What do you want to do?"),
        list: option_list,
      });
      if (!selectedOption) {
        return;
      }
      if (selectedOption === "confirmOrder") {
        await this.data.call("sale.order", "action_confirm", [clickedOrderId]);
      } else if (selectedOption === "cancelOrder") {
        this.dialog.add(ConfirmationDialog, {
          title: _t("Sale Confirmation"),
          body: _t(
            "Are you sure you want to Cancel %s Order!!!!",
            sale_order.name,
          ),
          confirmLabel: _t("Cancel Order"),
          cancelLabel: _t("Discard"),
          confirm: () => {
            this.data.call("sale.order", "action_cancel", [clickedOrderId], {
              context: { disable_cancel_warning: true },
            });
          },
          cancel: async () => {},
          dismiss: async () => {},
        });
      } else if (selectedOption === "moreOptions") {
        await super.onClickSaleOrder(...arguments);
      } else {
        await this.handleSaleOrderAction(selectedOption);
      }
    }
  },
  getSaleOrderActions() {
    /*Add new action option*/
    // const actions = super.getSaleOrderActions()
    // actions.push({ id: actions.length + 1, label: _t("Action Name"), item: "action_item" })
    return [];
  },
  async handleSaleOrderAction(action) {
    /*you will recive selected action item hear*/
    return;
  },
  async settleSO(sale_order, orderFiscalPos) {
    // 1. Filter out lines that are missing products to prevent crashes in base Odoo
    if (sale_order && sale_order.order_line) {
      const initialCount = sale_order.order_line.length;
      sale_order.order_line = sale_order.order_line.filter((line) => {
        if (line.display_type === "line_note" || line.display_type === "line_section") {
          return true;
        }
        if (line.is_downpayment && !this.config.down_payment_product_id) {
          console.error("❌ [odooextra_possales_edit_salebridge] Downpayment product not configured in POS!");
          return false;
        }
        return !!(line.product_id || line.is_downpayment);
      });
      if (sale_order.order_line.length < initialCount) {
        console.warn(`⚠️ [odooextra_possales_edit_salebridge] Filtered out ${initialCount - sale_order.order_line.length} invalid lines.`);
      }
    }

    // 2. Pre-load missing products
    const productIds = sale_order.order_line
      .map((l) => (typeof l.product_id === "object" ? l.product_id?.id : l.product_id))
      .filter(
        (id) =>
          id && typeof id === "number" && !this.models["product.product"].get(id),
      );

    if (productIds.length > 0) {
      console.log(
        "🔍 [odooextra_possales_edit_salebridge] Pre-loading missing products:",
        productIds,
      );
      try {
        await this.data.read("product.product", productIds);
      } catch (error) {
        console.error(
          "❌ [odooextra_possales_edit_salebridge] Failed to pre-load products:",
          error,
        );
      }
    }
    return await super.settleSO(...arguments);
  },
  async addLineToOrder(vals, order, opts = {}, configure = true) {
    if (!vals || !vals.product_id) {
      console.warn(
        "⚠️ [odooextra_possales_edit_salebridge] addLineToOrder called without product_id. Skipping line.",
      );
      return this._getDummyLine();
    }

    let productId = vals.product_id;
    if (typeof productId === "object" && productId !== null) {
      productId = productId.id;
    }

    if (productId) {
      let product = this.models["product.product"].get(productId);
      if (!product || !product.taxes_id) {
        console.warn(
          "⚠️ [odooextra_possales_edit_salebridge] Product missing or not in cache, fetching:",
          productId,
        );
        try {
          await this.data.read("product.product", [productId]);
          product = this.models["product.product"].get(productId);
        } catch (err) {}
      }

      if (product && product.taxes_id) {
        // Replace the potential ID or foreign record with the official POS reactive record
        vals.product_id = product;
      } else {
        console.error(
          "❌ [odooextra_possales_edit_salebridge] Could not resolve product with taxes_id:",
          productId,
        );
        this.env.services.notification.add(
          _t("Skipping line: Product %s is not available in POS.", productId),
          { type: "warning" },
        );
        return this._getDummyLine();
      }
    }
    return await super.addLineToOrder(...arguments);
  },
  _getDummyLine() {
    // Return a "Safe" object that won't crash the base Odoo settleSO logic
    return {
      get_product: () => ({ tracking: "none" }),
      setQuantityFromSOL: () => {},
      set_unit_price: () => {},
      set_discount: () => {},
      delete: () => {},
      update: () => {},
      uiState: {},
      qty: 0,
    };
  },
});

