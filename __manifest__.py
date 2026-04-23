{
    'name': 'MDCK: Create Sales Order From POS',
    'version': '18.0.0.1',
    'category': 'Sales/Point of Sale',
    'summary': 'MDCK Bridge | Create backend Sales Orders directly from POS interface',
    'author': 'Modoock',
    'description': '''
    ''',
    'website': 'https://www.modoock.com/',
    'support': 'support@warlocktechnologies.com',
    'depends': ['point_of_sale', 'sale_management','web','pos_sale'],
    "data": [
        'views/res_config_settings.xml',
        'views/report_invoice.xml',
        'views/report_saleorder.xml',
    ],
    'assets': {
        'point_of_sale._assets_pos': [
            "/odooextra_possales_edit_salebridge/static/src/app/control_buttons/control_buttons.xml",
            "/odooextra_possales_edit_salebridge/static/src/app/control_buttons/control_buttons.js",
            "/odooextra_possales_edit_salebridge/static/src/app/delivery_date_popup/delivery_date_popup.xml",
            "/odooextra_possales_edit_salebridge/static/src/app/delivery_date_popup/delivery_date_popup.js",
            "/odooextra_possales_edit_salebridge/static/src/app/delivery_date_popup/delivery_date_popup.scss",
            "/odooextra_possales_edit_salebridge/static/src/overrides/models/pos_store.js",
        ],
    },
    'images': ['static/images/screen_image.png'],
    'price': 00.00,
    'currency': "USD",
    'application': True,
    'installable': True,
    'auto_install': False,
    'license': 'OPL-1',
}

