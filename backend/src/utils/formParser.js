const cheerio = require('cheerio');

/**
 * Parse an HTML form exported from Google Sheets
 * @param {string} htmlContent - The HTML content of the form
 * @returns {Object} - The parsed structure and fields
 */
exports.parseHtmlForm = (htmlContent) => {
  try {
    // Load the HTML content
    const $ = cheerio.load(htmlContent);

    // Extract the title
    const title = $('title').text() || $('h1').first().text() || '';

    // Extract CSS content
    let cssContent = '';
    $('style').each((i, el) => {
      cssContent += $(el).html() || '';
    });

    // Initialize structure
    const structure = {
      title,
      tables: [],
      sections: [],
      formType: 'standard'
    };

    // Extract tables
    const tables = [];
    $('table').each((tableIndex, tableEl) => {
      const table = {
        id: `table_${tableIndex}`,
        headers: [],
        rows: [],
        rowCount: 0,
        colCount: 0
      };

      // Extract headers
      $(tableEl).find('tr').first().find('th, td').each((colIndex, headerEl) => {
        const headerText = $(headerEl).text().trim();
        table.headers.push({
          id: `header_${tableIndex}_${colIndex}`,
          text: headerText,
          colSpan: parseInt($(headerEl).attr('colspan') || '1', 10),
          rowSpan: parseInt($(headerEl).attr('rowspan') || '1', 10)
        });
      });

      // Extract rows
      $(tableEl).find('tr').slice(1).each((rowIndex, rowEl) => {
        const row = {
          id: `row_${tableIndex}_${rowIndex}`,
          cells: []
        };

        $(rowEl).find('td').each((colIndex, cellEl) => {
          const cellText = $(cellEl).text().trim();
          const cellHtml = $(cellEl).html();
          const hasInput = $(cellEl).find('input, select, textarea').length > 0;

          row.cells.push({
            id: `cell_${tableIndex}_${rowIndex}_${colIndex}`,
            text: cellText,
            html: cellHtml,
            hasInput,
            colSpan: parseInt($(cellEl).attr('colspan') || '1', 10),
            rowSpan: parseInt($(cellEl).attr('rowspan') || '1', 10),
            backgroundColor: extractBackgroundColor($(cellEl))
          });
        });

        table.rows.push(row);
      });

      // Calculate dimensions
      table.rowCount = table.rows.length + 1; // +1 for header row
      table.colCount = Math.max(
        table.headers.length,
        ...table.rows.map(row => row.cells.length)
      );

      tables.push(table);
    });

    structure.tables = tables;

    // Determine form type based on tables
    if (tables.length > 0) {
      if (tables.length === 1 && tables[0].rowCount > 5) {
        structure.formType = 'table';
      } else if (tables.length > 1) {
        structure.formType = 'complex';
      }
    }

    // Extract fields
    const fields = [];

    // Process input fields
    $('input, select, textarea').each((i, el) => {
      const $el = $(el);
      const type = $el.attr('type') || 'text';
      const name = $el.attr('name') || `field_${i}`;
      const id = $el.attr('id') || name;

      // Find the closest table cell
      const $cell = $el.closest('td');
      const cellText = $cell.length ? $cell.text().trim() : '';

      // Determine label from cell text or nearby label
      let label = '';
      const $label = $(`label[for="${id}"]`);
      if ($label.length) {
        label = $label.text().trim();
      } else if (cellText && cellText !== $el.val()) {
        // Use cell text as label if it's not the same as the input value
        label = cellText;
      } else {
        // Try to find a label from the previous cell
        const $prevCell = $cell.prev();
        if ($prevCell.length) {
          label = $prevCell.text().trim();
        }
      }

      // Clean up label if it's too long
      if (label.length > 50) {
        label = `${label.substring(0, 47)  }...`;
      }

      // If still no label, use the name
      if (!label) {
        label = name.replace(/([A-Z])/g, ' $1')
          .replace(/_/g, ' ')
          .replace(/^./, str => str.toUpperCase());
      }

      // Determine field type
      let fieldType = 'text';
      let options = [];

      if (type === 'checkbox') {
        fieldType = 'checkbox';
      } else if (type === 'radio') {
        fieldType = 'radio';

        // Find all radio buttons with the same name
        const radioGroup = $(`input[type="radio"][name="${name}"]`);
        if (radioGroup.length > 1) {
          radioGroup.each((j, radio) => {
            const $radio = $(radio);
            const value = $radio.val() || '';
            const radioLabel = $(`label[for="${$radio.attr('id')}"]`).text().trim() || value;

            options.push({
              label: radioLabel,
              value
            });
          });
        }
      } else if (el.tagName.toLowerCase() === 'select') {
        fieldType = 'select';

        // Extract options
        $el.find('option').each((j, option) => {
          const $option = $(option);
          const value = $option.val() || '';
          const text = $option.text().trim();

          options.push({
            label: text,
            value
          });
        });
      } else if (el.tagName.toLowerCase() === 'textarea') {
        fieldType = 'textarea';
      } else if (type === 'number') {
        fieldType = 'number';
      } else if (type === 'date') {
        fieldType = 'date';
      }

      // Detect special field types based on context
      if (label.toLowerCase().includes('temp') || cellText.toLowerCase().includes('temp')) {
        fieldType = 'temperature';
      } else if (label.toLowerCase().includes('weight') || cellText.toLowerCase().includes('weight')) {
        fieldType = 'weight';
      } else if (label.toLowerCase().includes('lot') || cellText.toLowerCase().includes('lot')) {
        fieldType = 'lotNumber';
      } else if (
        label.toLowerCase().includes('initial') ||
        cellText.toLowerCase().includes('initial') ||
        label.toLowerCase().includes('monitor') ||
        cellText.toLowerCase().includes('monitor')
      ) {
        fieldType = 'initials';
      } else if (
        label.toLowerCase().includes('yes/no') ||
        cellText.toLowerCase().includes('yes/no') ||
        (options.length === 2 &&
         options.some(o => o.label.toLowerCase() === 'yes') &&
         options.some(o => o.label.toLowerCase() === 'no'))
      ) {
        fieldType = 'yesno';
        options = [
          { label: 'Yes', value: 'yes' },
          { label: 'No', value: 'no' }
        ];
      } else if (
        label.toLowerCase().includes('pass/fail') ||
        cellText.toLowerCase().includes('pass/fail') ||
        (options.length === 2 &&
         options.some(o => o.label.toLowerCase() === 'pass') &&
         options.some(o => o.label.toLowerCase() === 'fail'))
      ) {
        fieldType = 'passfail';
        options = [
          { label: 'Pass', value: 'pass' },
          { label: 'Fail', value: 'fail' }
        ];
      } else if (
        label.toLowerCase().includes('species') ||
        cellText.toLowerCase().includes('species')
      ) {
        fieldType = 'species';
        options = [
          { label: 'Beef', value: 'beef' },
          { label: 'Swine', value: 'swine' },
          { label: 'Buffalo', value: 'buffalo' },
          { label: 'Sheep', value: 'sheep' },
          { label: 'Goat', value: 'goat' },
          { label: 'Other', value: 'other' }
        ];
      }

      // Determine if this is a CCP field
      const isCCP =
        label.toLowerCase().includes('ccp') ||
        cellText.toLowerCase().includes('ccp') ||
        $cell.html().toLowerCase().includes('ccp');

      // Find position in table
      let position = null;
      if ($cell.length) {
        const $row = $cell.closest('tr');
        const $table = $row.closest('table');

        if ($table.length && $row.length) {
          const tableIndex = $('table').index($table);
          const rowIndex = $table.find('tr').index($row);
          const colIndex = $row.find('td, th').index($cell);

          position = {
            table: tableIndex,
            row: rowIndex,
            column: colIndex
          };
        }
      }

      // Add the field
      fields.push({
        name,
        label,
        type: fieldType,
        options,
        required: $el.attr('required') !== undefined,
        position,
        isCriticalControlPoint: isCCP
      });
    });

    return {
      structure,
      fields,
      cssContent
    };
  } catch (error) {
    console.error('Error parsing HTML form:', error);
    throw new Error(`Failed to parse HTML form: ${error.message}`);
  }
};

/**
 * Extract background color from an element
 * @param {Object} $el - Cheerio element
 * @returns {string|null} - Background color or null
 */
function extractBackgroundColor($el) {
  // Check inline style
  const style = $el.attr('style') || '';
  const bgColorMatch = style.match(/background-color:\s*([^;]+)/i);

  if (bgColorMatch && bgColorMatch[1]) {
    return bgColorMatch[1].trim();
  }

  // Check class for common color classes
  const className = $el.attr('class') || '';

  if (className.includes('red') || className.includes('danger')) {
    return 'red';
  } else if (className.includes('green') || className.includes('success')) {
    return 'green';
  } else if (className.includes('yellow') || className.includes('warning')) {
    return 'yellow';
  } else if (className.includes('blue') || className.includes('info')) {
    return 'blue';
  } else if (className.includes('gray') || className.includes('grey') || className.includes('secondary')) {
    return 'gray';
  }

  return null;
}
