export default {
  name: 'order',
  title: 'Замовлення мерчу',
  type: 'document',
  fields: [
    {
      name: 'orderId',
      title: 'Замовлення',
      type: 'string',
      readOnly: true,
      validation: (Rule) => Rule.required(),
    },
    {
      name: 'status',
      title: 'Статус',
      type: 'string',
      initialValue: 'pending',
      options: {
        list: [
          {title: 'Очікує оплати', value: 'pending'},
          {title: 'Оплачено', value: 'paid'},
          {title: 'Помилка оплати', value: 'failed'},
          {title: 'Відправлено', value: 'shipped'},
        ],
      },
      validation: (Rule) => Rule.required(),
    },
    {
      name: 'item',
      title: 'Товар',
      type: 'reference',
      to: [{type: 'merchItem'}],
    },
    {
      name: 'itemTitle',
      title: 'Назва товару',
      type: 'string',
      readOnly: true,
    },
    {
      name: 'amount',
      title: 'Ціна',
      type: 'number',
      readOnly: true,
      validation: (Rule) => Rule.required().positive(),
    },
    {
      name: 'customerName',
      title: 'Ім\'я покупця',
      type: 'string',
    },
    {
      name: 'phone',
      title: 'Номер телефону',
      type: 'string',
    },
    {
      name: 'instagram',
      title: 'Інстаграм',
      type: 'string',
    },
    {
      name: 'novaPoshta',
      title: 'Відділення Нової Пошти',
      type: 'string',
    },
    {
      name: 'comment',
      title: 'Коментар',
      type: 'text',
    },
    {
      name: 'liqpayPaymentId',
      title: 'Номер платежу',
      type: 'string',
      readOnly: true,
    },
    {
      name: 'paidAt',
      title: 'Дата оплати',
      type: 'datetime',
      readOnly: true,
    },
    {
      name: 'ttn',
      title: 'Номер ТТН',
      type: 'string',
    },
  ],
  preview: {
    select: {
      orderId: 'orderId',
      customerName: 'customerName',
      status: 'status',
      amount: 'amount',
    },
    prepare(selection) {
      return {
        title: `${selection.orderId}, ${selection.customerName}`,
        subtitle: `${selection.status}, ${selection.amount} грн.`,
      }
    },
  },
}
