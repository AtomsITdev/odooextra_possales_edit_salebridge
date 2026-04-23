import { Component, useState } from "@odoo/owl";
import { Dialog } from "@web/core/dialog/dialog";
import { DateTimePicker } from "@web/core/datetime/datetime_picker";
import { _t } from "@web/core/l10n/translation";

export class DeliveryDatePopup extends Component {
  static template = "odooextra_possales_edit_salebridge.DeliveryDatePopup";
  static components = { Dialog, DateTimePicker };
  static props = {
    title: { type: String, optional: true },
    getPayload: { type: Function },
    close: { type: Function },
  };

  setup() {
    this._t = _t;
    this.state = useState({
      commitmentDate: luxon.DateTime.now().plus({ days: 1 }),
    });
  }

  get currentDate() {
    return luxon.DateTime.now().toLocaleString(luxon.DateTime.DATE_MED);
  }

  get selectedDeliveryDate() {
    return this.state.commitmentDate.toLocaleString(
      luxon.DateTime.DATETIME_MED,
    );
  }

  onDateSelect(date) {
    this.state.commitmentDate = date;
  }

  confirm() {
    this.props.getPayload({
      confirmed: true,
      payload: this.state.commitmentDate.toFormat("yyyy-MM-dd HH:mm:ss"),
    });
    this.props.close();
  }

  cancel() {
    this.props.getPayload({ confirmed: false });
    this.props.close();
  }
}

