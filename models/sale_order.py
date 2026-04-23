# -*- coding: utf-8 -*-

from odoo import _, api, fields, models

class SaleOrder(models.Model):
    _inherit = 'sale.order'

    is_pos_created = fields.Boolean(string='Create from POS')
    
    @api.model
    def _load_pos_data_domain(self, data):
        """Override to allow loading Sale Orders regardless of the state of linked POS orders.
        This fixes the issue where deposits from previous days were not reachable.
        We also filter for orders with unpaid amounts to keep the list clean.
        """
        return [('state', 'in', ['sale', 'draft']), ('partner_id', '!=', False), ('amount_unpaid', '>', 0)]


    @api.model
    def create_saleorder_from_pos(self, oderdetails):
        vals = {}
        saleorder_id = self.env['sale.order'].create({
            'partner_id': oderdetails.get('partner_id'),
            'date_order': fields.Datetime.now(),
            'commitment_date': oderdetails.get('commitment_date'),
            'is_pos_created': True,
            'state': 'draft',
            })
        vals['name'] = saleorder_id.name
        vals['id'] = saleorder_id.id
        for key in oderdetails:
            if key not in ['partner_id', 'tax_amount', 'commitment_date']:
                line_data = oderdetails.get(key)
                if isinstance(line_data, dict) and 'product' in line_data:
                    saleorder_id.order_line = [(0, 0, {
                        'product_id': line_data.get('product'),
                        'product_uom_qty':  line_data.get('quantity'),
                        'price_unit': line_data.get('price'),
                        'discount': line_data.get('discount'),
                    })]
        return vals
